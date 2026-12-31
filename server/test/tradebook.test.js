import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { col, startServer } from './helpers.js';

const { tradeNeeds } = await import('../src/modules/tradebook/domain/tradeNeeds.js');

/*
 * Le carnet d'échange : ce que je cherche, ce que j'échange, et où c'est
 * rangé. Le téléphone le garde pour s'en servir sans réseau.
 */

describe('ce qu\'une carte laisse à échanger', () => {
  const besoins = (carte) => { const { wanted, printings, spare, spares } = tradeNeeds(carte); return [wanted, printings.join('+'), spare, spares]; };

  it('cherche une carte par classeur, et cède le reste', () => {
    assert.deepEqual(besoins({ quantity: 0 }), [1, '', 0, {}]);
    assert.deepEqual(besoins({ quantity: 1 }), [0, '', 0, {}]);
    assert.deepEqual(besoins({ quantity: 5 }), [0, '', 4, {}]);
    assert.deepEqual(besoins({ quantity: 1, runs: 3 }), [2, '', 0, {}]);
    assert.deepEqual(besoins({ quantity: 5, runs: 3 }), [0, '', 2, {}]);
  });

  it('ne cède pas la reverse qui complète un master set, et cherche celle qui manque', () => {
    const asked = ['Standard', 'Reverse'];
    assert.deepEqual(besoins({ quantity: 2, held: { Standard: 1, Reverse: 1 }, asked }), [0, '', 0, {}]);
    assert.deepEqual(besoins({ quantity: 4, held: { Standard: 4 }, asked }), [1, 'Reverse', 3, { Standard: 3 }]);
    assert.deepEqual(besoins({ quantity: 4, held: { Standard: 1, Reverse: 3 }, asked, runs: 2 }), [0, '', 1, { Reverse: 1 }]);
    assert.deepEqual(besoins({ quantity: 0, asked }), [2, 'Standard+Reverse', 0, {}]);
  });

  it('garde la variété quand rien ne la demande, et ne cherche pas hors de l\'objectif', () => {
    assert.deepEqual(besoins({ quantity: 2, held: { Standard: 1, Reverse: 1 } }), [0, '', 1, { Reverse: 1 }]);
    assert.deepEqual(besoins({ quantity: 4, held: { Standard: 1, Reverse: 3 }, runs: 2 }), [0, '', 2, { Reverse: 2 }]);
    assert.deepEqual(besoins({ quantity: 0, inGoal: false }), [0, '', 0, {}]);
    assert.deepEqual(besoins({ quantity: 3, inGoal: false }), [0, '', 2, {}]);
  });

  it('rend toujours le compte : ce qui part tirage par tirage est ce qui est en trop', () => {
    for (let standard = 0; standard < 5; standard += 1) for (let reverse = 0; reverse < 5; reverse += 1) for (let runs = 1; runs < 4; runs += 1) {
      const held = { ...(standard ? { Standard: standard } : {}), ...(reverse ? { Reverse: reverse } : {}) };
      for (const asked of [[], ['Standard', 'Reverse']]) {
        const { spare, spares } = tradeNeeds({ quantity: standard + reverse, held, runs, asked });
        assert.equal(Object.values(spares).reduce((a, b) => a + b, 0), spare, JSON.stringify({ held, runs, asked }));
        assert.ok(Object.entries(spares).every(([version, n]) => n <= held[version] - (asked.length ? 1 : 0)), JSON.stringify({ held, runs, asked, spares }));
      }
    }
  });
});

describe('le carnet d\'échange, par l\'API', () => {
  let app;
  let alice;
  let bob;
  let serie;
  let privee;
  before(async () => {
    app = await startServer();
    alice = await app.makeUser('alice');
    bob = await app.makeUser('bob');
    const chef = await app.makeUser('chef', 'superadmin');
    const { data } = await chef.staff.post('/service/series', { categoryId: String(app.category._id), name: 'Six', setNumber: 'SIX', language: 'FR' });
    app.created.series.push(data._id);
    serie = data._id;
    for (let i = 1; i <= 6; i += 1) {
      await chef.staff.post(`/service/series/${serie}/cards`, { number: `00${i}/006`, name: `Carte ${i}`, versions: i <= 2 ? ['Standard', 'Reverse'] : ['Standard'] });
    }
    await chef.staff.patch(`/service/series/${serie}`, { goals: [{ key: 'master', cards: '1-5', versions: '*' }] });
    assert.equal((await chef.staff.post(`/service/series/${serie}/publish`)).status, 200);
    const cartes = await col.cards().find({ name: /^Carte/ }).sort({ index: 1 }).toArray();
    assert.equal((await alice.client.patch(`/api/series/${serie}`, { tracked: true, goal: 'master', binder: { rows: 2, cols: 2, place: 'Salon' } })).status, 200);
    const lines = [{ cardId: cartes[0]._id, quantity: 3 }, { cardId: cartes[1]._id, quantity: 1, version: 'Reverse' }, { cardId: cartes[4]._id, quantity: 1 }];
    assert.equal((await alice.client.post('/api/collection/batches', { lines })).status, 201);
    const importee = await bob.client.post('/api/series/import', { series: { name: 'À Bob', code: 'BOB', setNumber: 'BOB' }, cards: [{ number: '1/1', name: 'Unique' }] });
    privee = importee.data.series._id;
  });
  after(async () => { await app.stop(); });

  const sommaire = async (qui = alice) => (await qui.client.get('/api/v1/tradebook')).data.data;
  const cartes = (ids, qui = alice) => qui.client.get(`/api/v1/tradebook/cards?series=${ids}`);

  it('dit ses séries, leur objectif et où elles sont rangées', async () => {
    const [ligne, ...reste] = await sommaire();
    assert.equal(reste.length, 0);
    assert.deepEqual([ligne.name, ligne.runs, ligne.goal.key, ligne.place, ligne.total, ligne.owned], ['Six', 1, 'master', 'Salon', 6, 3]);
  });

  it('dit, carte par carte, ce qu\'on a, ce qu\'on cherche, ce qu\'on cède et sa pochette', async () => {
    const { columns, data: [six] } = (await cartes(serie)).data;
    const lues = six.cards.map((row) => Object.fromEntries(columns.map((nom, i) => [nom, row[i] ?? 0])));
    assert.deepEqual([six.pockets, six.volumes], [4, 1]);
    assert.deepEqual(lues.map((c) => c.pocket), [1, 2, 3, 4, 5, 0]);
    assert.deepEqual(lues.map((c) => c.quantity), [3, 1, 0, 0, 1, 0]);
    assert.deepEqual(lues.map((c) => c.wanted), [1, 1, 1, 1, 0, 0]);
    assert.deepEqual(lues.map((c) => c.printings), [['Reverse'], ['Standard'], 0, 0, 0, 0]);
    assert.deepEqual(lues.map((c) => c.spare), [2, 0, 0, 0, 0, 0]);
    assert.deepEqual([lues[0].held, lues[0].spares, lues[1].held], [{ Standard: 3 }, { Standard: 2 }, { Reverse: 1 }]);
  });

  it('change de repère dès que la collection change, et pas avant', async () => {
    const [{ stamp }] = await sommaire();
    assert.equal((await sommaire())[0].stamp, stamp);
    assert.equal((await cartes(serie)).data.data[0].stamp, stamp);
    const { _id } = await col.cards().findOne({ name: 'Carte 5' });
    assert.equal((await alice.client.post(`/api/collection/cards/${_id}/increment`, { delta: 1 })).status, 200);
    assert.notEqual((await sommaire())[0].stamp, stamp);
  });

  it('ne montre rien de la série privée d\'un autre', async () => {
    assert.deepEqual((await sommaire(bob)).map((s) => s.name), ['À Bob']);
    assert.deepEqual((await cartes(privee)).data.data, []);
    assert.equal((await cartes(privee, bob)).data.data[0].cards.length, 1);
    assert.equal((await cartes('')).status, 400);
    assert.equal((await cartes('nimporte')).status, 400);
  });

  it('retrouve une carte par son numéro et une ligne lue dessus', async () => {
    const lire = (number, names, qui = alice) => qui.client.get(`/api/v1/cards/identify?number=${encodeURIComponent(number)}&names=${encodeURIComponent(names)}`);
    const { data } = await lire('003/006', 'Niveau 2\nCARTE 3\nFaiblesse');
    assert.deepEqual([data.card.name, data.series.name, data.card.qty], ['Carte 3', 'Six', 0]);
    assert.equal((await lire('003/006', 'Carte 4')).status, 404);
    assert.equal((await lire('1/1', 'Unique')).status, 404);
    assert.equal((await lire('1/1', 'Unique', bob)).status, 200);
    assert.equal((await lire('003/006', '')).status, 400);
  });

  it('donne l\'identifiant et les tirages d\'une carte du carnet, par sa série et son rang', async () => {
    const [{ id }] = await sommaire();
    const { data } = await alice.client.get(`/api/v1/cards/identify?series=${id}&index=5`);
    assert.equal(data.card.name, 'Carte 5');
    assert.equal(data.card.qty, Object.values(data.card.held).reduce((sum, n) => sum + n, 0));
    assert.ok(data.card.versions.length > 0);
    assert.equal((await alice.client.get(`/api/v1/cards/identify?series=${privee}&index=1`)).status, 404);
    assert.equal((await alice.client.get('/api/v1/cards/identify?series=non&index=1')).status, 400);
  });
});
