import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { col, startServer } from './helpers.js';

/*
 * Classeurs favoris : un cœur par classeur (une série faite trois fois en a
 * trois), propre à chaque compte, gardé par l'export du classeur.
 */

let app;
let alice;
let bob;
const series = [];

before(async () => {
  app = await startServer();
  alice = await app.makeUser('alice');
  bob = await app.makeUser('bob');
  const chef = await app.makeUser('chef', 'superadmin');
  for (const name of ['Une', 'Deux']) {
    const { data } = await chef.client.post('/api/admin/series', { categoryId: String(app.category._id), name, setNumber: name.toUpperCase(), language: 'FR' });
    app.created.series.push(data._id);
    await chef.client.post(`/api/admin/series/${data._id}/cards`, { name: `${name} 1` });
    assert.equal((await chef.client.post(`/api/admin/series/${data._id}/publish`)).status, 200);
    series.push(data);
  }
  for (const s of series) assert.equal((await alice.client.patch(`/api/series/${s._id}`, { tracked: true })).status, 200);
});
after(async () => { await app.stop(); });

const suivies = async (who, query = '') => (await who.client.get(`/api/series?tracked=true${query}`)).data.data.map((s) => [s.name, s.starred]);

describe('classeurs favoris', () => {
  it('se marquent un par un, sans doublon, et se retirent', async () => {
    const [une] = series;
    assert.deepEqual((await alice.client.get(`/api/series/${une._id}`)).data.starred, []);
    const r = await alice.client.patch(`/api/series/${une._id}`, { starred: [2, 1, 2] });
    assert.deepEqual([r.status, r.data.starred], [200, [1, 2]]);
    assert.deepEqual((await alice.client.get('/api/v1/series/tracked')).data.data.map((s) => s.starred), [[], [1, 2]]);
    assert.deepEqual((await alice.client.patch(`/api/series/${une._id}`, { starred: [] })).data.starred, []);
  });

  it('refuse ce qui n\'est pas un classeur', async () => {
    for (const faux of [[0], [21], ['1'], 1, { 1: true }]) {
      assert.equal((await alice.client.patch(`/api/series/${series[0]._id}`, { starred: faux })).status, 400, JSON.stringify(faux));
    }
  });

  it('filtre « Mes séries », et n\'appartient qu\'à son compte', async () => {
    await alice.client.patch(`/api/series/${series[1]._id}`, { starred: [1] });
    assert.deepEqual(await suivies(alice, '&starred=true'), [['Deux', [1]]]);
    assert.equal((await suivies(alice)).length, 2);
    assert.deepEqual(await suivies(bob, '&starred=true'), []);
    assert.equal(await col.userSeries().countDocuments({ 'starred.0': { $exists: true } }), 1);
  });

  it('part avec l\'export du classeur', async () => {
    const file = (await alice.client.get(`/api/binders/${series[1]._id}/export`)).data;
    assert.deepEqual(file.settings.starred, [1]);
    await alice.client.patch(`/api/series/${series[1]._id}`, { starred: [] });
    assert.equal((await alice.client.post('/api/binders/import', { binder: file, mode: 'merge' })).status, 201);
    assert.deepEqual((await alice.client.get(`/api/series/${series[1]._id}`)).data.starred, [1]);
  });
});
