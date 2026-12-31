import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { col, startServer } from './helpers.js';
import { migrateIdentifiers } from '../src/bootstrap/migrations/migrateIdentifiers.js';
import { cardIdentifier } from '../src/modules/cards/domain/cardIdentifier.js';

/*
 * L'identifiant de carte, écrit comme en bas des cartes Pokémon
 * (« DLR-fr-007/103 »), que l'application mobile reconstitue à la caméra.
 */

let app;
let alice;
let bob;
let chef;
let seriesId;

before(async () => {
  app = await startServer();
  alice = await app.makeUser('alice');
  bob = await app.makeUser('bob');
  chef = await app.makeUser('chef', 'superadmin');

  const res = await alice.client.post('/api/series/import', {
    categoryId: String(app.category._id),
    series: { setNumber: '103', code: 'DLR', language: 'FR', name: 'Règne de test', printedTotal: 103 },
    cards: [
      { number: '007/103', name: 'Apireine' },
      { number: '051/103', name: 'Onix' },
      { number: '141/103', name: 'Méga de test' },
    ],
  });
  assert.equal(res.status, 201);
  seriesId = String(res.data.seriesId);
});

after(async () => {
  await app?.stop();
});

const identifiersOf = async (id) => (await col.cards().find({ seriesId: new ObjectId(String(id)) }).sort({ index: 1 }).toArray())
  .map((c) => c.identifier);

describe('identifiant de carte', () => {
  it('s\'écrit comme sur la carte, pour toute série', () => {
    assert.equal(cardIdentifier({ code: 'DLR', language: 'FR' }, '007/103'), 'DLR-fr-007/103');
    assert.equal(cardIdentifier({ code: 'dlr', language: 'fr' }, ' 007 / 103 '), 'DLR-fr-007/103');
    assert.equal(cardIdentifier({ setNumber: '103', language: 'FR' }, '007/103'), '103-fr-007/103', 'sans code : le numéro de série');
    assert.equal(cardIdentifier({ code: 'OP01', language: 'EN' }, 'OP01-001'), 'OP01-en-OP01-001', 'un autre jeu');
    assert.equal(cardIdentifier({ code: 'DLR' }, '007/103'), null, 'sans langue, pas d\'identifiant');
    assert.equal(cardIdentifier({ code: 'DLR', language: 'FR' }, ''), null);
  });

  it('est posé à l\'import, sur chaque carte', async () => {
    const series = await col.series().findOne({ code: 'DLR' });
    assert.deepEqual(await identifiersOf(series._id), ['DLR-fr-007/103', 'DLR-fr-051/103', 'DLR-fr-141/103']);
  });

  it('accompagne chaque carte du deck mobile', async () => {
    const { data } = await alice.client.get(`/api/v1/series/${seriesId}/deck`);
    assert.equal(data.series.printedTotal, 103);
    assert.equal(data.cards.find((c) => c.name === 'Apireine').identifier, 'DLR-fr-007/103');
  });

  it('retrouve une carte par son identifiant, et seulement pour qui la voit', async () => {
    const telephone = app.client();
    await telephone.login('alice', alice.password, { client: 'mobile' });
    const res = await telephone.get(`/api/v1/cards/identify?id=${encodeURIComponent('DLR-fr-007/103')}`);
    assert.equal(res.status, 200);
    assert.equal(res.data.card.name, 'Apireine');
    assert.equal(res.data.card.qty, 0);
    assert.equal(res.data.series.name, 'Règne de test');

    const casse = await telephone.get(`/api/v1/cards/identify?id=${encodeURIComponent('dlr-FR-051/103')}`);
    assert.equal(casse.data.card?.name, 'Onix', 'la casse lue par la caméra ne compte pas');

    assert.equal((await bob.client.get(`/api/cards/identify?id=${encodeURIComponent('DLR-fr-007/103')}`)).status, 404, 'série privée d\'un autre');
    assert.equal((await telephone.get(`/api/v1/cards/identify?id=${encodeURIComponent('DLR-fr-999/103')}`)).status, 404);
    assert.equal((await telephone.get('/api/v1/cards/identify?id=n-importe-quoi')).status, 404);
    assert.equal((await telephone.get('/api/v1/cards/identify')).status, 400);
  });

  it('suit le code et la langue quand l\'administration les change', async () => {
    const created = await chef.staff.post('/service/series', {
      categoryId: String(app.category._id), name: 'Série à recoder', setNumber: 'IDX', language: 'FR',
    });
    assert.equal(created.status, 201);
    const id = created.data._id;
    app.created.series.push(id);
    const card = await chef.staff.post(`/service/series/${id}/cards`, { name: 'Carte X', number: '001/050' });
    assert.equal(card.status, 201);
    assert.deepEqual(await identifiersOf(card.data.seriesId), ['IDX-fr-001/050']);

    const patched = await chef.staff.patch(`/service/series/${id}`, { code: 'IDZ', language: 'EN' });
    assert.equal(patched.status, 200);
    assert.deepEqual(await identifiersOf(card.data.seriesId), ['IDZ-en-001/050']);
  });

  it('est rattrapé une seule fois pour les cartes d\'avant', async () => {
    const series = await col.series().findOne({ code: 'DLR' });
    await col.cards().updateMany({ seriesId: series._id }, { $unset: { identifier: '' } });
    const first = await migrateIdentifiers();
    assert.ok(first.series >= 1);
    assert.deepEqual(await identifiersOf(series._id), ['DLR-fr-007/103', 'DLR-fr-051/103', 'DLR-fr-141/103']);
    assert.equal((await migrateIdentifiers()).series, 0, 'sans effet la seconde fois');
  });
});
