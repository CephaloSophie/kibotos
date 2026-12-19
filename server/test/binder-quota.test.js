import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { col, PNG, startServer } from './helpers.js';

/*
 * La limite de classeurs d'un compte : 3 par défaut, réglée dans
 * l'administration (défaut et compte par compte). Un classeur = une série
 * suivie faite une fois ; seule une hausse au-delà de la limite est refusée.
 */

let app;
let chef;
let bob;
const series = [];

async function serieDuCatalogue(nom, code) {
  const res = await chef.client.post('/api/admin/series', {
    categoryId: String(app.category._id), name: nom, setNumber: code, language: 'FR',
  });
  assert.equal(res.status, 201, JSON.stringify(res.data));
  app.created.series.push(res.data._id);
  assert.equal((await chef.client.post(`/api/admin/series/${res.data._id}/cards`, { name: `${nom} 1` })).status, 201);
  assert.equal((await chef.client.post(`/api/admin/series/${res.data._id}/publish`)).status, 200);
  return res.data._id;
}

const suivre = (who, id, body = { tracked: true }) => who.client.patch(`/api/series/${id}`, body);
const limites = async (who) => (await who.client.get('/api/series/binders')).data;

before(async () => {
  app = await startServer();
  chef = await app.makeUser('chef', 'superadmin');
  bob = await app.makeUser('bob');
  for (const [nom, code] of [['Alpha', 'ALP'], ['Bêta', 'BET'], ['Gamma', 'GAM'], ['Delta', 'DEL']]) {
    series.push(await serieDuCatalogue(nom, code));
  }
});
after(async () => { await app.stop(); });

describe('limite de classeurs par compte', () => {
  it('compte 3 classeurs par défaut : une série faite trois fois en prend trois', async () => {
    assert.deepEqual(await limites(bob), { used: 0, max: 3, remaining: 3, custom: false });
    assert.equal((await suivre(bob, series[0])).status, 200);
    assert.equal((await suivre(bob, series[0], { runs: 3 })).status, 200);
    assert.deepEqual(await limites(bob), { used: 3, max: 3, remaining: 0, custom: false });
  });

  it('refuse une hausse au-delà, sans rien écrire', async () => {
    const plus = await suivre(bob, series[1]);
    assert.equal(plus.status, 409);
    assert.match(plus.data.error, /Limite de 3 classeurs atteinte \(vous en avez 3\)/);
    assert.equal((await col.userSeries().findOne({ userId: bob.user._id, tracked: true, name: 'Bêta' })), null);
    const fois = await suivre(bob, series[0], { runs: 4 });
    assert.equal(fois.status, 409);
    assert.equal((await col.userSeries().findOne({ userId: bob.user._id, name: 'Alpha' })).runs, 3);
  });

  it('laisse toujours baisser, et libère un classeur', async () => {
    assert.equal((await suivre(bob, series[0], { runs: 2 })).status, 200);
    assert.equal((await suivre(bob, series[1])).status, 200);
    assert.equal((await limites(bob)).used, 3);
    // Un nombre de fois réglé sur une série non suivie ne prend rien : elle n'est pas sur l'étagère.
    assert.equal((await suivre(bob, series[2], { runs: 5 })).status, 200);
    assert.equal((await limites(bob)).used, 3);
    assert.equal((await suivre(bob, series[2])).status, 409);
  });

  it('le super administrateur règle la limite d\'un compte, journalisée', async () => {
    const fixe = await chef.client.patch(`/api/admin/users/${bob.user._id}`, { maxBinders: 10 });
    assert.equal(fixe.status, 200, JSON.stringify(fixe.data));
    assert.equal(fixe.data.maxBinders, 10);
    assert.deepEqual(await limites(bob), { used: 3, max: 10, remaining: 7, custom: true });
    assert.equal((await suivre(bob, series[2])).status, 200);
    const ligne = await col.auditLogs().findOne({ action: 'user.update', 'changes.field': 'maxBinders' });
    assert.deepEqual(ligne.changes.find((c) => c.field === 'maxBinders'), { field: 'maxBinders', from: null, to: 10 });

    const liste = await chef.client.get('/api/admin/users?q=bob');
    assert.deepEqual(liste.data.data[0].binders, { used: 8, max: 10, custom: true });
    assert.equal(liste.data.meta.defaultMaxBinders, 3);

    for (const mauvais of [0, 1001, 2.5, 'dix']) {
      assert.equal((await chef.client.patch(`/api/admin/users/${bob.user._id}`, { maxBinders: mauvais })).status, 400, String(mauvais));
    }
  });

  it('une limite abaissée ne retire rien : elle bloque seulement les hausses', async () => {
    assert.equal((await chef.client.patch(`/api/admin/users/${bob.user._id}`, { maxBinders: 1 })).status, 200);
    assert.deepEqual(await limites(bob), { used: 8, max: 1, remaining: 0, custom: true });
    assert.equal((await col.userSeries().countDocuments({ userId: bob.user._id, tracked: true })), 3);
    assert.equal((await suivre(bob, series[3])).status, 409);
    assert.equal((await suivre(bob, series[2], { runs: 4 })).status, 200, 'une baisse passe');
    assert.equal((await suivre(bob, series[2], { tracked: false })).status, 200);
  });

  it('le défaut se règle dans l\'administration, et null rend un compte au défaut', async () => {
    assert.equal((await chef.client.patch(`/api/admin/users/${bob.user._id}`, { maxBinders: null })).status, 200);
    const reglage = await chef.client.patch('/api/admin/settings', { maxBinders: 6 });
    assert.equal(reglage.status, 200, JSON.stringify(reglage.data));
    assert.equal(reglage.data.maxBinders, 6);
    assert.deepEqual(await limites(bob), { used: 3, max: 6, remaining: 3, custom: false });
    assert.ok(await col.auditLogs().findOne({ action: 'settings.update', 'changes.to': 6 }));
    assert.equal((await chef.client.patch('/api/admin/settings', { maxBinders: 0 })).status, 400);

    // Réservé au super administrateur.
    const admin = await app.makeUser('adela', 'admin');
    assert.equal((await admin.client.patch('/api/admin/settings', { maxBinders: 99 })).status, 403);
    assert.equal((await bob.client.get('/api/admin/settings')).status, 403);
    assert.equal((await chef.client.patch('/api/admin/settings', { maxBinders: 3 })).status, 200);
  });

  it('une série importée ou créée sans classeur libre entre quand même, sans être suivie', async () => {
    assert.equal((await suivre(bob, series[3])).status, 409, 'trois classeurs sur trois');
    const imp = await bob.client.post('/api/series/import', {
      categoryId: String(app.category._id),
      series: { setNumber: 'PROMO', code: 'PROMO', name: 'Mes promos' },
      cards: [{ number: '001/001', name: 'Promo', image: PNG }],
    });
    assert.equal(imp.status, 201, JSON.stringify(imp.data));
    assert.equal(imp.data.tracked, false);
    assert.match(imp.data.warning, /Limite de 3 classeurs/);
    app.created.series.push(imp.data.seriesId);

    const perso = await bob.client.post('/api/series/custom', { name: 'Hors catalogue' });
    assert.equal(perso.status, 201, JSON.stringify(perso.data));
    assert.equal(perso.data.tracked, false);
    assert.match(perso.data.warning, /Limite/);
    assert.equal((await limites(bob)).used, 3);
  });
});
