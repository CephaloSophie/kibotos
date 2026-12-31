import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { col, startServer } from './helpers.js';

/*
 * Ce qu'un collectionneur fait de ses cartes, de bout en bout : lots, compteurs,
 * échanges et sorties, pointage, import et export. Chaque écriture qui se dit
 * annulable est annulée, et la collection doit redevenir exactement la même.
 */

let app;
let alice;
let seriesId;
let cards; // identifiants des 20 cartes, dans l'ordre des numéros

const SOURCE_PRICE = 2; // valeur retenue : 3,20 €

before(async () => {
  app = await startServer();
  alice = await app.makeUser('alice');
  const res = await alice.client.post('/api/series/import', {
    categoryId: String(app.category._id),
    series: { setNumber: 'TST', name: 'Série d\'essai', code: 'TST', language: 'FR' },
    cards: Array.from({ length: 20 }, (_, i) => ({ number: `${String(i + 1).padStart(3, '0')}/020`, name: `Carte ${i + 1}`, priceEur: SOURCE_PRICE })),
  });
  assert.equal(res.status, 201, JSON.stringify(res.data));
  seriesId = String(res.data.seriesId);
  const catalog = await col.cards().find({ seriesId: new ObjectId(seriesId) }).sort({ index: 1 }).toArray();
  cards = catalog.map((card) => String(card._id));
});
after(() => app.stop());

/** Chaque scénario part d'une collection vide, dans la base jetable des tests. */
beforeEach(async () => {
  const userId = alice.user._id;
  await Promise.all([col.items(), col.batches(), col.movements(), col.inventories()].map((c) => c.deleteMany({ userId })));
  await alice.client.post('/api/stats/recompute');
});

/** `own({ 1: 5, 5: 8 })` : 5 exemplaires de la carte n° 1, 8 de la n° 5. */
async function own(quantities) {
  const lines = Object.entries(quantities).map(([number, quantity]) => ({ cardId: cards[number - 1], quantity }));
  const res = await alice.client.post('/api/collection/batches', { lines });
  assert.equal(res.status, 201, JSON.stringify(res.data));
  return res.data;
}

/** La collection réduite à l'essentiel : carte → dates de ses exemplaires. */
async function snapshot() {
  const items = await col.items().find({ userId: alice.user._id }).toArray();
  return Object.fromEntries(items.map((item) => [
    cards.indexOf(String(item.cardId)) + 1,
    { quantity: item.quantity, copies: item.copies.map((copy) => copy.acquiredAt.toISOString()).sort() },
  ]).sort(([a], [b]) => a - b));
}
const quantities = async () => Object.fromEntries(Object.entries(await snapshot()).map(([number, { quantity }]) => [number, quantity]));
const stats = async () => (await alice.client.get(`/api/series/${seriesId}`)).data.stats;
const sum = (values) => values.reduce((total, value) => total + value, 0);

describe('compteurs', () => {
  it('compte 25 exemplaires en double sur 4 cartes : l\'exemple de l\'architecte', async () => {
    await own({ 1: 5, 5: 8, 7: 3, 11: 9, 12: 1 });
    const { duplicatedCopies, duplicatedCards, singles, ownedQty, ownedDistinct, extraCopies, missing, levels } = await stats();
    assert.deepEqual({ duplicatedCopies, duplicatedCards, singles }, { duplicatedCopies: 25, duplicatedCards: 4, singles: 1 });
    assert.equal(ownedQty, singles + duplicatedCopies);
    assert.equal(ownedDistinct, singles + duplicatedCards);
    assert.equal(extraCopies, ownedQty - ownedDistinct);
    assert.equal(missing, 20 - ownedDistinct);
    assert.equal(sum(levels.map((level) => level.owned)), ownedQty);
  });

  it('valorise au prix source majoré, et rend le prix source à l\'export', async () => {
    await own({ 1: 2 });
    assert.equal((await stats()).valueEur, 6.4);
    const file = (await alice.client.get(`/api/series/${seriesId}/export`)).data;
    assert.equal(file.cards[0].priceEur, SOURCE_PRICE);
  });
});

describe('lots', () => {
  it('annule une ligne, puis le lot entier', async () => {
    await own({ 1: 1, 2: 1 });
    const previous = await snapshot();
    const batch = await own({ 1: 2, 3: 4 });
    assert.deepEqual(await quantities(), { 1: 3, 2: 1, 3: 4 });

    const line = batch.lines.find((l) => String(l.cardId) === cards[2]);
    assert.equal((await alice.client.del(`/api/collection/batches/${batch._id}/lines/${line._id}`)).data.remaining, 1);
    assert.deepEqual(await quantities(), { 1: 3, 2: 1 });

    assert.equal((await alice.client.del(`/api/collection/batches/${batch._id}`)).status, 200);
    assert.deepEqual(await snapshot(), previous);
    assert.equal((await stats()).ownedQty, 2);
  });
});

describe('écritures simultanées', () => {
  it('n\'en perd aucune : seize « + » d\'un coup font seize exemplaires', async () => {
    const plus = () => alice.client.post(`/api/collection/cards/${cards[0]}/increment`, { delta: 1 });
    const answers = await Promise.all(Array.from({ length: 16 }, plus));
    assert.deepEqual([...new Set(answers.map((res) => res.status))], [200]);
    assert.deepEqual(await quantities(), { 1: 16 });
    assert.equal((await stats()).ownedQty, 16);
  });

  it('une écriture refusée laisse passer la suivante', async () => {
    const [refused, accepted] = await Promise.all([
      alice.client.post('/api/collection/batches', { lines: [] }),
      alice.client.post('/api/collection/batches', { lines: [{ cardId: cards[1], quantity: 1 }] }),
    ]);
    assert.deepEqual([refused.status, accepted.status], [400, 201]);
    assert.deepEqual(await quantities(), { 2: 1 });
  });
});

describe('échanges et sorties', () => {
  const give = (body) => alice.client.post('/api/movements', body);

  for (const kind of ['trade', 'gift', 'sale', 'loss']) {
    it(`${kind} : retire la carte cédée, et l'annulation remet l'état d'avant`, async () => {
      await own({ 1: 3, 2: 1 });
      const previous = await snapshot();
      const res = await give({ kind, outCardId: cards[0], quantity: 2, ...(kind === 'trade' ? { inCardId: cards[4] } : {}) });
      assert.equal(res.status, 201, JSON.stringify(res.data));
      assert.deepEqual(await quantities(), kind === 'trade' ? { 1: 1, 2: 1, 5: 2 } : { 1: 1, 2: 1 });
      assert.equal(res.data.priceEur, kind === 'sale' ? 0.1 : null, 'une vente vaut 10 centimes par défaut');

      assert.equal((await alice.client.del(`/api/movements/${res.data._id}`)).status, 200);
      assert.deepEqual(await snapshot(), previous, 'les mêmes exemplaires, à leur date');
      assert.equal((await alice.client.del(`/api/movements/${res.data._id}`)).status, 400, 'une seule fois');
    });
  }

  it('rend aussi la note, les étiquettes et les favoris d\'une carte partie en entier', async () => {
    const list = await alice.client.post('/api/favorites', { name: 'À garder' });
    const favoriteId = String(list.data._id);
    await alice.client.post('/api/collection/batches', {
      lines: [{ cardId: cards[2], quantity: 1, acquiredAt: '2026-01-05T12:00:00.000Z', note: 'Offerte', tags: ['rare'], favoriteIds: [favoriteId] }],
    });
    const read = async () => {
      const { copies, tags, favoriteIds } = await col.items().findOne({ userId: alice.user._id, cardId: new ObjectId(cards[2]) });
      return { copies, tags, favoriteIds: favoriteIds.map(String) };
    };
    const previous = await read();
    const gift = await give({ kind: 'gift', outCardId: cards[2], quantity: 1 });
    assert.deepEqual(await quantities(), {});
    const [listed] = (await alice.client.get('/api/movements')).data.data;
    assert.equal(listed.out.copies, undefined, 'l\'historique n\'a pas à les porter');
    assert.equal((await alice.client.del(`/api/movements/${gift.data._id}`)).status, 200);
    assert.deepEqual(await read(), previous);
    assert.deepEqual([previous.tags, previous.copies[0].note], [['rare'], 'Offerte']);
    await alice.client.del(`/api/favorites/${favoriteId}`);
  });

  it('une annulation refusée ne retire rien : la carte reçue reste', async () => {
    await own({ 1: 1 });
    // Une carte cédée puis dépubliée ne peut plus revenir.
    const { insertedId } = await col.cards().insertOne({
      seriesId: new ObjectId(), index: 1, name: 'Dépubliée', number: '1/1', ownerId: null, published: true, versions: [],
    });
    await alice.client.post('/api/collection/batches', { lines: [{ cardId: String(insertedId), quantity: 1 }] });
    const trade = await give({ kind: 'trade', outCardId: String(insertedId), inCardId: cards[4] });
    assert.equal(trade.status, 201, JSON.stringify(trade.data));
    await col.cards().updateOne({ _id: insertedId }, { $set: { published: false } });
    assert.equal((await alice.client.del(`/api/movements/${trade.data._id}`)).status, 400);
    assert.deepEqual(await quantities(), { 1: 1, 5: 1 });
    await col.cards().deleteOne({ _id: insertedId });
  });

  it('cède les exemplaires les plus récents : le premier garnit le classeur', async () => {
    const at = (day) => `2026-01-${day}T12:00:00.000Z`;
    const lines = ['05', '01', '09'].map((day) => ({ cardId: cards[0], quantity: 1, acquiredAt: at(day) }));
    assert.equal((await alice.client.post('/api/collection/batches', { lines })).status, 201);
    await give({ kind: 'gift', outCardId: cards[0], quantity: 2 });
    assert.deepEqual((await snapshot())[1].copies, [at('01')]);
  });

  it('refuse sans rien écrire : plus que possédé, échange sans retour, type inconnu', async () => {
    await own({ 1: 1 });
    const previous = await snapshot();
    for (const body of [
      { kind: 'gift', outCardId: cards[0], quantity: 2 },
      { kind: 'gift', outCardId: cards[9] },
      { kind: 'trade', outCardId: cards[0] },
      { kind: 'trade', outCardId: cards[0], inCardId: cards[0] },
      { kind: 'sale', outCardId: cards[0], priceEur: -1 },
      { kind: 'vol', outCardId: cards[0] },
    ]) {
      const res = await give(body);
      assert.ok(res.status >= 400 && res.status < 500, `${JSON.stringify(body)} → ${res.status}`);
    }
    assert.deepEqual(await snapshot(), previous);
    assert.equal(await col.movements().countDocuments({ userId: alice.user._id }), 0);
  });
});

describe('pointage', () => {
  /** Compte chaque ligne ; `counted` donne l'écart d'une carte, les autres sont conformes. */
  async function countAll(counted) {
    const session = (await alice.client.post('/api/inventory/sessions', { scope: 'all', seriesId })).data;
    for (const line of session.lines) {
      const number = cards.indexOf(String(line.cardId)) + 1;
      const res = await alice.client.patch(`/api/inventory/sessions/${session._id}/lines/${line._id}`, { counted: counted[number] ?? line.expected });
      assert.equal(res.status, 200);
    }
    return session._id;
  }
  const close = (id, apply) => alice.client.post(`/api/inventory/sessions/${id}/close`, { apply });

  it('aligne la collection : les manques sortent comme pertes, annulables', async () => {
    await own({ 1: 3, 2: 1, 3: 1 });
    const res = await close(await countAll({ 1: 1, 3: 2 }), true);
    assert.deepEqual([res.data.conformes, res.data.manquants, res.data.surplus, res.data.unresolved], [1, 1, 1, 0]);
    assert.deepEqual(await quantities(), { 1: 1, 2: 1, 3: 2 });

    const losses = await col.movements().find({ userId: alice.user._id, kind: 'loss' }).toArray();
    assert.deepEqual(losses.map((loss) => loss.out.quantity), [2]);
    assert.equal((await alice.client.del(`/api/movements/${losses[0]._id}`)).status, 200);
    assert.equal((await quantities())[1], 3);
  });

  it('laisse les écarts ouverts : rien ne bouge, l\'anomalie remonte', async () => {
    await own({ 1: 3, 2: 1 });
    const previous = await snapshot();
    const id = await countAll({ 1: 1 });
    assert.equal((await close(id, false)).data.unresolved, 1);
    assert.deepEqual(await snapshot(), previous);
    const { issues } = (await alice.client.get('/api/inventory/issues')).data;
    assert.deepEqual(issues.find((issue) => issue.kind === 'ecart-pointage').cards.map(({ quantity, expected }) => [quantity, expected]), [[1, 3]]);
    assert.equal((await close(id, true)).status, 400, 'un pointage ne se clôture qu\'une fois');
  });
});

describe('import de la collection', () => {
  const load = (list, mode) => alice.client.post('/api/collection/import', {
    mode, payload: { format: 'pokedex-collection/1', cards: list.map(([number, quantity]) => ({ ref: `${String(number).padStart(3, '0')}/TST`, quantity })) },
  });

  it('refuse un fichier faux en entier, avant toute écriture', async () => {
    await own({ 1: 1 });
    const previous = await snapshot();
    assert.equal((await load([[2, 1], [3, 0]], 'merge')).status, 400);
    assert.equal((await alice.client.post('/api/collection/import', { payload: { cards: [{ ref: '002/TST', quantity: 1 }] } })).status, 400);
    assert.deepEqual(await snapshot(), previous);
  });

  it('recharge son propre export sur une collection vidée', async () => {
    await own({ 1: 3, 2: 1, 9: 2 });
    const previous = await quantities();
    const file = (await alice.client.get('/api/collection/export')).data;
    await col.items().deleteMany({ userId: alice.user._id });
    const res = await alice.client.post('/api/collection/import', { payload: file, mode: 'set' });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.deepEqual(await quantities(), previous);
  });
});
