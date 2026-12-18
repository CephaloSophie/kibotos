import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { col, startServer } from './helpers.js';

/*
 * Le booster d'une série (combien de cartes un lot d'ajout accepte, et si une
 * carte répétée compte) et les couvertures de chaque classeur.
 */

let app;
let chef;
let alice;
let petite; // booster de 3 cartes différentes
let libre; // aucun réglage : 50
const cartes = { petite: [], libre: [] };

async function serieDuCatalogue(nom, code, booster, n) {
  const res = await chef.client.post('/api/admin/series', {
    categoryId: String(app.category._id), name: nom, setNumber: code, language: 'FR', ...(booster !== undefined ? { booster } : {}),
  });
  assert.equal(res.status, 201, JSON.stringify(res.data));
  const id = res.data._id;
  app.created.series.push(id);
  const ids = [];
  for (let i = 1; i <= n; i += 1) {
    const c = await chef.client.post(`/api/admin/series/${id}/cards`, { name: `${nom} ${i}` });
    assert.equal(c.status, 201);
    ids.push(c.data._id);
  }
  assert.equal((await chef.client.post(`/api/admin/series/${id}/publish`)).status, 200);
  return { id, ids };
}

const lot = (who, lines) => who.client.post('/api/collection/batches', { lines });
const quantite = async (userId, cardId) => (await col.items().findOne({ userId, cardId: new ObjectId(cardId) }))?.quantity ?? 0;

before(async () => {
  app = await startServer();
  chef = await app.makeUser('chef', 'superadmin');
  alice = await app.makeUser('alice');
  const p = await serieDuCatalogue('Petit booster', 'PTB', { size: 3, countRepeats: false }, 6);
  petite = p.id; cartes.petite = p.ids;
  const l = await serieDuCatalogue('Sans réglage', 'SRG', undefined, 4);
  libre = l.id; cartes.libre = l.ids;
});
after(async () => { await app.stop(); });

describe('booster d\'une série', () => {
  it('donne le booster effectif aux collectionneurs : réglé, ou 50 par défaut', async () => {
    const a = await alice.client.get(`/api/series/${petite}`);
    assert.deepEqual(a.data.booster, { size: 3, countRepeats: false, custom: true });
    const b = await alice.client.get(`/api/series/${libre}`);
    assert.deepEqual(b.data.booster, { size: 50, countRepeats: false, custom: false });
    const deck = await alice.client.get(`/api/v1/series/${petite}/deck`);
    assert.equal(deck.data.series.booster.size, 3);
  });

  it('refuse un lot trop gros sans rien écrire', async () => {
    const res = await lot(alice, cartes.petite.slice(0, 4).map((cardId) => ({ cardId, quantity: 1 })));
    assert.equal(res.status, 400);
    assert.match(res.data.error, /Petit booster.*3 cartes différentes au plus/);
    for (const id of cartes.petite.slice(0, 4)) assert.equal(await quantite(alice.user._id, id), 0, 'rien n\'est écrit');
  });

  it('ne compte pas les répétitions quand la série le dit', async () => {
    const res = await lot(alice, [
      { cardId: cartes.petite[0], quantity: 3 },
      { cardId: cartes.petite[1], quantity: 1 },
      { cardId: cartes.petite[2], quantity: 2 },
    ]);
    assert.equal(res.status, 201, JSON.stringify(res.data));
    assert.equal(await quantite(alice.user._id, cartes.petite[0]), 3);
  });

  it('borne chaque série d\'un lot mêlé par son propre booster', async () => {
    const ok = await lot(alice, [
      ...cartes.petite.slice(3, 6).map((cardId) => ({ cardId, quantity: 1 })),
      ...cartes.libre.map((cardId) => ({ cardId, quantity: 1 })),
    ]);
    assert.equal(ok.status, 201, '3 de la petite + 4 de la libre');
  });

  it('compte les répétitions quand l\'administration le règle, et le journal le garde', async () => {
    const res = await chef.client.patch(`/api/admin/series/${petite}`, { booster: { size: 3, countRepeats: true } });
    assert.equal(res.status, 200);
    assert.deepEqual(res.data.booster, { size: 3, countRepeats: true });
    const log = await col.auditLogs().find({ action: 'series.update' }).sort({ _id: -1 }).limit(1).next();
    assert.ok(log.changes.some((c) => c.field === 'booster'), 'le changement est journalisé');

    const trop = await lot(alice, [{ cardId: cartes.petite[0], quantity: 2 }, { cardId: cartes.petite[1], quantity: 2 }]);
    assert.equal(trop.status, 400);
    assert.match(trop.data.error, /3 exemplaires au plus/);
    const juste = await lot(alice, [{ cardId: cartes.petite[0], quantity: 2 }, { cardId: cartes.petite[1], quantity: 1 }]);
    assert.equal(juste.status, 201);

    // Corriger la ligne pour dépasser : refusé. La garder telle quelle : permis.
    const line = juste.data.lines[1];
    const plus = await alice.client.patch(`/api/collection/batches/${juste.data._id}/lines/${line._id}`, { quantity: 2 });
    assert.equal(plus.status, 400);
    const note = await alice.client.patch(`/api/collection/batches/${juste.data._id}/lines/${line._id}`, { note: 'vérifiée' });
    assert.equal(note.status, 200);
  });

  it('reste corrigeable pour un lot validé avant qu\'on abaisse le booster', async () => {
    const avant = await lot(alice, cartes.libre.slice(0, 3).map((cardId) => ({ cardId, quantity: 1 })));
    assert.equal(avant.status, 201);
    assert.equal((await chef.client.patch(`/api/admin/series/${libre}`, { booster: { size: 2 } })).status, 200);
    const line = avant.data.lines[0];
    const res = await alice.client.patch(`/api/collection/batches/${avant.data._id}/lines/${line._id}`, { quantity: 1, note: 'recomptée' });
    assert.equal(res.status, 200, 'la correction n\'alourdit pas le lot');
  });

  it('refuse un réglage hors bornes, et le booster d\'une série du catalogue au collectionneur', async () => {
    for (const booster of [{ size: 0 }, { size: 51 }, { size: 2.5 }, 'dix']) {
      assert.equal((await chef.client.patch(`/api/admin/series/${petite}`, { booster })).status, 400, JSON.stringify(booster));
    }
    const res = await alice.client.patch(`/api/series/${petite}`, { booster: { size: 9 } });
    assert.equal(res.status, 400);
    assert.match(res.data.error, /administration/);
  });

  it('se règle par le propriétaire sur sa série privée, et suit l\'export', async () => {
    const imp = await alice.client.post('/api/series/import', {
      categoryId: String(app.category._id),
      series: { setNumber: 'PRV', code: 'PRV', name: 'Ma série', booster: { size: 5, countRepeats: true } },
      cards: [{ number: '001/002', name: 'Une' }, { number: '002/002', name: 'Deux' }],
    });
    assert.equal(imp.status, 201, JSON.stringify(imp.data));
    const id = String(imp.data.seriesId);
    assert.equal((await alice.client.get(`/api/series/${id}`)).data.booster.size, 5, 'lu dans le fichier importé');
    const res = await alice.client.patch(`/api/series/${id}`, { booster: { size: 7 } });
    assert.equal(res.status, 200);
    assert.deepEqual(res.data.booster, { size: 7, countRepeats: false, custom: true });
  });
});

describe('couvertures des classeurs', () => {
  it('garde une couverture par classeur ; celle du classeur 1 donne la couleur de la série', async () => {
    const res = await alice.client.patch(`/api/series/${petite}`, {
      runs: 2,
      covers: {
        1: { theme: 'holo', title: 'Le premier' },
        2: { theme: 'cuir', layout: 'bandeau', show: ['pourcentage', 'serie'] },
      },
    });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal(res.data.theme, 'holo');
    assert.deepEqual(res.data.covers, { 1: { title: 'Le premier' }, 2: { theme: 'cuir', layout: 'bandeau', show: ['serie', 'pourcentage'] } });
    const deck = await alice.client.get(`/api/v1/series/${petite}/deck`);
    assert.equal(deck.data.series.covers[2].theme, 'cuir');
    assert.equal(deck.data.series.runs, 2);
  });

  it('refuse une couverture, une mise en page, une information ou un classeur inconnus', async () => {
    for (const covers of [
      { 2: { theme: 'arc-en-ciel' } },
      { 2: { layout: 'diagonale' } },
      { 2: { show: ['poids'] } },
      { 21: { theme: 'cuir' } },
      [{ theme: 'cuir' }],
    ]) {
      assert.equal((await alice.client.patch(`/api/series/${petite}`, { covers })).status, 400, JSON.stringify(covers));
    }
  });

  it('borne le titre et efface tout avec null', async () => {
    const long = await alice.client.patch(`/api/series/${petite}`, { covers: { 2: { title: 'x'.repeat(90) } } });
    assert.equal(long.data.covers[2].title.length, 40);
    const vide = await alice.client.patch(`/api/series/${petite}`, { covers: null });
    assert.deepEqual(vide.data.covers, {});
  });
});
