import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { col, startServer } from './helpers.js';
import { getDb } from '../src/core/database/connection.js';
import { ensureSchemas, RULES } from '../src/core/database/schemas.js';
import { ROLES } from '../src/modules/auth/domain/roles.js';
import { checkIntegrity } from '../src/modules/integrity/services/checkIntegrity.js';

const REFUSED = { code: 121 };
const LEGACY = { bypassDocumentValidation: true };

/** Une série privée de trois cartes, dont deux possédées. */
async function collectorWithCards(ctx, name) {
  const collector = await ctx.makeUser(name);
  const { client } = collector;
  const { series } = (await client.post('/api/series/import', {
    series: { name: 'Essai', code: 'ESS', setNumber: 'ESS' }, cards: [1, 2, 3].map((n) => ({ number: `${n}/3`, name: `Carte ${n}` })),
  })).data;
  const cards = (await client.get(`/api/series/${series._id}/cards?sort=index`)).data.data;
  const batch = await client.post('/api/collection/batches', { lines: [{ cardId: cards[0]._id, quantity: 3 }, { cardId: cards[1]._id, quantity: 1 }] });
  assert.equal(batch.status, 201, JSON.stringify(batch.data));
  return { ...collector, series, cards };
}

describe('la base se défend elle-même', () => {
  let ctx;
  let owner;
  let item;
  before(async () => {
    ctx = await startServer();
    owner = await collectorWithCards(ctx, 'camille');
    item = await col.items().findOne({ userId: owner.user._id, quantity: 3 });
  });
  after(() => ctx.stop());

  it('refuse une quantité qui n\'est pas le compte de ses exemplaires', async () => {
    await assert.rejects(col.items().updateOne({ _id: item._id }, { $set: { quantity: 7 } }), REFUSED);
    await assert.rejects(col.items().updateOne({ _id: item._id }, { $pop: { copies: 1 } }), REFUSED);
    await assert.rejects(col.items().updateOne({ _id: item._id }, { $set: { quantity: 0, copies: [] } }), REFUSED);
  });

  it('refuse une donnée qui n\'est à personne', async () => {
    const { _id, ...rest } = item;
    await assert.rejects(col.items().insertOne({ ...rest, cardId: new ObjectId(), userId: null }), REFUSED);
    await assert.rejects(col.favorites().insertOne({ name: 'À personne' }), REFUSED);
    assert.ok(_id);
  });

  it('refuse un portefeuille négatif, et des compteurs qui ne s\'additionnent pas', async () => {
    await col.wallets().deleteMany({ userId: owner.user._id });
    const wallet = { userId: owner.user._id, diamonds: -1, scanCredits: 0, binders: [], ops: [] };
    await assert.rejects(col.wallets().insertOne(wallet), REFUSED);
    await assert.rejects(col.userSeries().updateOne({ userId: owner.user._id }, { $inc: { 'stats.singles': 1 } }), REFUSED);
    await assert.rejects(col.userSeries().updateOne({ userId: owner.user._id }, { $set: { runs: 21 } }), REFUSED);
  });

  it('connaît les mêmes rôles que le code', () => {
    assert.deepEqual([...RULES.users.$jsonSchema.properties.role.enum].sort(), [...ROLES].sort());
  });

  it('ne bloque pas un document d\'avant ses règles', async () => {
    const userId = new ObjectId();
    const { insertedId } = await col.favorites().insertOne({ userId, label: 'sans nom' }, LEGACY);
    await col.favorites().updateOne({ _id: insertedId }, { $set: { color: '#123456' } });
    assert.equal((await col.favorites().findOne({ _id: insertedId })).color, '#123456');
    await col.favorites().deleteOne({ _id: insertedId });
  });

  it('ne repose pas une règle déjà en place', async () => {
    const sent = [];
    const db = getDb();
    const spied = { listCollections: () => db.listCollections(), createCollection: (name) => sent.push(name), command: async (c) => sent.push(c) };
    assert.deepEqual(await ensureSchemas(spied), []);
    assert.deepEqual(sent, []);
  });

  it('s\'ouvre quand même sans le droit de changer les règles, et le dit', async () => {
    const denied = {
      listCollections: () => ({ toArray: async () => Object.keys(RULES).map((name) => ({ name, options: {} })) }),
      command: async () => { throw Object.assign(new Error('not authorized'), { code: 13 }); },
    };
    assert.deepEqual(await ensureSchemas(denied), Object.keys(RULES));
  });
});

describe('npm run data:check', () => {
  let ctx;
  let owner;
  before(async () => {
    ctx = await startServer();
    owner = await collectorWithCards(ctx, 'noa');
  });
  after(() => ctx.stop());

  const faults = async () => Object.fromEntries((await checkIntegrity()).filter((r) => r.count).map((r) => [r.label, r]));

  it('n\'a rien à redire d\'une base saine', async () => {
    assert.deepEqual(await faults(), {});
  });

  it('montre une carte que le catalogue n\'a plus, et la liste de favoris disparue', async () => {
    const [card] = owner.cards;
    const gone = new ObjectId();
    await col.items().updateOne({ userId: owner.user._id, quantity: 3 }, { $push: { favoriteIds: gone } });
    await col.cards().deleteOne({ _id: new ObjectId(card._id) });
    const found = await faults();
    assert.deepEqual(found['Cartes possédées que le catalogue n\'a plus']?.sample, [card._id]);
    assert.deepEqual(found['Listes de favoris disparues où des cartes sont encore rangées']?.sample, [String(gone)]);
    assert.equal(found['Séries dont le nombre de cartes annoncé n\'est pas le bon']?.count, 1);
  });

  it('montre des compteurs faux et un document d\'avant les règles', async () => {
    await col.userSeries().updateOne({ userId: owner.user._id }, { $inc: { 'stats.ownedQty': 1, 'stats.singles': 1, 'stats.ownedDistinct': 1 } });
    await col.movements().insertOne({ userId: owner.user._id, kind: 'troc' }, LEGACY);
    const found = await faults();
    assert.equal(found['Classeurs dont les compteurs ne sont pas le compte de leurs cartes']?.count, 1);
    assert.equal(found['Documents de « movements » que la règle de leur collection refuserait']?.count, 1);
  });
});
