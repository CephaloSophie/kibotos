import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { col, startServer } from './helpers.js';

const { migrateCategories, MARQUE_CATEGORIES, EDITEUR_POKEMON } = await import('../src/bootstrap/migrations/migrateCategories.js');

/*
 * 2.2.0 : Pokémon est une catégorie parmi d'autres, chacune avec son éditeur ;
 * et chaque collectionneur choisit le classeur que le mobile ouvre à l'accueil.
 */

let app;
let chef;
let alice;
let bob;
const series = [];

before(async () => {
  app = await startServer();
  chef = await app.makeUser('chef', 'superadmin');
  alice = await app.makeUser('alice');
  bob = await app.makeUser('bob');
  for (const [nom, code] of [['Alpha', 'ALP'], ['Bêta', 'BET']]) {
    const res = await chef.staff.post('/service/series', {
      categoryId: String(app.category._id), name: nom, setNumber: code, language: 'FR',
    });
    assert.equal(res.status, 201, JSON.stringify(res.data));
    app.created.series.push(res.data._id);
    assert.equal((await chef.staff.post(`/service/series/${res.data._id}/cards`, { name: `${nom} 1` })).status, 201);
    assert.equal((await chef.staff.post(`/service/series/${res.data._id}/publish`)).status, 200);
    series.push(res.data._id);
  }
});
after(async () => { await app.stop(); });

describe('catégories et éditeurs (2.2.0)', () => {
  it('ouvre Yu-Gi-Oh!, Panini et Topps, donne son éditeur à Pokémon, et ne repasse jamais', async () => {
    await col.categories().updateOne({ slug: 'pokemon' }, { $unset: { publisher: '' } });
    const passe = await migrateCategories();
    assert.equal(passe.creees, 3);
    assert.equal((await col.categories().findOne({ slug: 'pokemon' })).publisher, EDITEUR_POKEMON);
    const publiees = (await alice.client.get('/api/categories')).data.data;
    const parSlug = Object.fromEntries(publiees.map((c) => [c.slug, c]));
    assert.equal(parSlug['yu-gi-oh'].publisher, 'Konami');
    assert.equal(parSlug.panini.publisher, 'Panini');
    assert.equal(parSlug.topps.publisher, 'Topps');
    assert.equal(parSlug.pokemon.publisher, EDITEUR_POKEMON);
    // Chaque ouverture est au journal de l'administration.
    assert.equal(await col.auditLogs().countDocuments({ action: 'category.publish', 'target.label': { $in: ['Yu-Gi-Oh!', 'Panini', 'Topps'] } }), 3);

    // Une catégorie supprimée ensuite ne revient pas.
    await col.categories().deleteOne({ slug: 'topps' });
    assert.deepEqual(await migrateCategories(), { creees: 0, deja: true });
    assert.equal(await col.categories().findOne({ slug: 'topps' }), null);
    assert.ok(await col.migrations().findOne({ _id: MARQUE_CATEGORIES }));
  });

  it('se règle dans l\'administration, et le journal le garde', async () => {
    const panini = await col.categories().findOne({ slug: 'panini' });
    const res = await chef.staff.patch(`/service/categories/${panini._id}`, { publisher: 'Panini S.p.A.' });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal((await col.categories().findOne({ _id: panini._id })).publisher, 'Panini S.p.A.');
    const trace = await col.auditLogs().findOne({ action: 'category.update', 'target.label': 'Panini' });
    assert.deepEqual(trace.changes.find((c) => c.field === 'publisher'), { field: 'publisher', from: 'Panini', to: 'Panini S.p.A.' });
    const cree = await chef.staff.post('/service/categories', { name: 'Lorcana', publisher: 'Ravensburger' });
    assert.equal(cree.status, 201, JSON.stringify(cree.data));
    assert.equal((await col.categories().findOne({ slug: 'lorcana' })).publisher, 'Ravensburger');
  });
});

describe('classeur d\'accueil', () => {
  const regler = (who, id, body) => who.client.patch(`/api/series/${id}`, body);
  const etat = (who, id) => col.userSeries().findOne({ userId: who.user._id, seriesId: new ObjectId(id) });

  it('n\'accepte qu\'une série suivie, au niveau donné', async () => {
    const refus = await regler(alice, series[0], { accueil: 1 });
    assert.equal(refus.status, 400);
    assert.match(refus.data.error, /Suivez d'abord la série/);
    assert.equal((await regler(alice, series[0], { tracked: true, runs: 2 })).status, 200);
    const ok = await regler(alice, series[0], { accueil: 2 });
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    assert.equal(ok.data.accueil, 2);
    assert.equal((await regler(alice, series[0], { accueil: 0 })).status, 400);
  });

  it('n\'en garde qu\'un par collection, et pour son seul compte', async () => {
    assert.equal((await regler(bob, series[0], { tracked: true })).status, 200);
    assert.equal((await regler(bob, series[0], { accueil: 1 })).status, 200);
    assert.equal((await regler(alice, series[1], { tracked: true })).status, 200);
    assert.equal((await regler(alice, series[1], { accueil: 1 })).status, 200);
    assert.equal((await etat(alice, series[0])).accueil, null);
    assert.equal((await etat(alice, series[1])).accueil, 1);
    assert.equal((await etat(bob, series[0])).accueil, 1);
    const suivies = (await alice.client.get('/api/series/tracked')).data.data;
    assert.deepEqual(suivies.filter((s) => s.accueil).map((s) => s.name), ['Bêta']);
  });

  it('quitte l\'accueil quand on ne suit plus la série, ou sur demande', async () => {
    assert.equal((await regler(alice, series[1], { tracked: false })).status, 200);
    assert.equal((await etat(alice, series[1])).accueil, null);
    assert.equal((await regler(bob, series[0], { accueil: null })).status, 200);
    assert.equal((await etat(bob, series[0])).accueil, null);
  });
});
