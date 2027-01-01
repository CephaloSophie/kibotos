import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { col, startServer } from './helpers.js';

/*
 * Le classeur tel qu'il est posé sur l'étagère, par l'API : ses feuilles, ses
 * tomes, ce qu'on y a déplacé. La règle de rangement elle-même est mesurée
 * dans pocket-plan.test.js.
 */

let app;
let alice;
let bob;
let serie;
const TOTAL = 10;

before(async () => {
  app = await startServer();
  alice = await app.makeUser('alice');
  bob = await app.makeUser('bob');
  const chef = await app.makeUser('chef', 'superadmin');
  const { data } = await chef.staff.post('/service/series', { categoryId: String(app.category._id), name: 'Dix', setNumber: 'DIX', language: 'FR' });
  app.created.series.push(data._id);
  serie = data._id;
  for (let i = 1; i <= TOTAL; i += 1) {
    await chef.staff.post(`/service/series/${serie}/cards`, { name: `Carte ${i}`, versions: i <= 2 ? ['Standard', 'Reverse'] : ['Standard'] });
  }
  const goals = [{ key: 'principal', cards: '1-4', versions: null }, { key: 'master', cards: '1-4', versions: '*' }];
  assert.equal((await chef.staff.patch(`/service/series/${serie}`, { goals })).status, 200);
  assert.equal((await chef.staff.post(`/service/series/${serie}/publish`)).status, 200);
  assert.equal((await alice.client.patch(`/api/series/${serie}`, { tracked: true, runs: 2 })).status, 200);
  const cartes = await col.cards().find({ seriesId: (await col.series().findOne({ name: 'Dix' }))._id }).sort({ index: 1 }).toArray();
  // Carte 1 : une ordinaire et deux reverses ; carte 2 : une ordinaire ; carte 9 : une.
  const lines = [
    { cardId: cartes[0]._id, quantity: 1 }, { cardId: cartes[0]._id, quantity: 2, version: 'Reverse' },
    { cardId: cartes[1]._id, quantity: 1 }, { cardId: cartes[8]._id, quantity: 1 },
  ];
  assert.equal((await alice.client.post('/api/collection/batches', { lines })).status, 201);
});
after(async () => { await app.stop(); });

const regle = async (corps, qui = alice) => (await qui.client.patch(`/api/series/${serie}`, corps)).data;
const classeur = async (q = '', qui = alice) => (await qui.client.get(`/api/series/${serie}/binder?${q}`)).data;
const range = (corps, qui = alice) => qui.client.post(`/api/series/${serie}/binder/arrange`, corps);
const cles = (vue) => vue.slots.flatMap((s) => (s.cards ?? []).map((c) => c?.pocketKey ?? '.')).join(' ');

describe('le classeur physique', () => {
  it('garde le format, les feuilles et l\'endroit ; une demande partielle n\'efface pas le reste', async () => {
    const pose = await regle({ binder: { rows: 2, cols: 2, sheets: 2, pageColor: '#101010', binding: 'rings', place: 'Salon' } });
    assert.deepEqual(pose.binder, { rows: 2, cols: 2, spread: 1, transparent: false, sheets: 2, pageColor: '#101010', binding: 'rings', place: 'Salon' });
    // Une application d'avant la 2.9.0 n'envoie que quatre champs.
    assert.equal((await regle({ binder: { rows: 2, cols: 2, spread: 1, transparent: true } })).binder.place, 'Salon');
    assert.deepEqual((await alice.client.get(`/api/v1/series/${serie}/deck`)).data.series.binder.sheets, 2);
    assert.equal((await alice.client.get(`/api/series/${serie}`)).data.binder.transparent, true);
  });

  it('s\'affiche avec toutes ses feuilles, puis en deux tomes', async () => {
    const vue = await classeur('page=4');
    assert.deepEqual([vue.pages, vue.volumes, vue.pageStats], [4, 1, { complete: 0, partial: 2, empty: 2 }]);
    assert.deepEqual(vue.pageMap[3], { page: 4, owned: 0, slots: 0, status: 'empty' });
    await regle({ binder: { sheets: 1 } });
    const tomes = await classeur('page=3&spread=2');
    assert.deepEqual([tomes.pages, tomes.volumes, tomes.volume], [4, 2, { volume: 2, page: 1, first: 3, last: 4 }]);
    assert.equal(tomes.slots[0].cover, 'left', 'le tome 2 s\'ouvre sur son carton');
    await regle({ binder: { sheets: null } });
    assert.equal((await classeur()).pages, 3);
  });

  it('se range à la main, et le dit au téléphone comme au web', async () => {
    assert.equal((await range({ action: 'move', from: 0, to: 5 })).status, 200);
    assert.equal(cles(await classeur()), '6 2 3 4');
    const vue = await classeur('page=2');
    assert.equal(cles(vue), '5 1 7 8');
    assert.equal(vue.arrangement.moved, 2);
    assert.equal((await classeur('find=1')).found.page, 2, 'aller à une carte mène où elle est vraiment');
    const { arrangements } = (await alice.client.get(`/api/v1/series/${serie}/deck`)).data.series.binder;
    assert.deepEqual(arrangements.all.placed, { 1: 5, 6: 0 });

    assert.deepEqual((await range({ action: 'lead', count: 4 })).data.binder.arrangements.all.blanks, [0, 1, 2, 3]);
    assert.equal((await range({ action: 'reset' })).data.binder.arrangements, undefined);
    assert.equal(cles(await classeur()), '1 2 3 4');
  });

  it('n\'a qu\'un rangement par objectif', async () => {
    await range({ action: 'move', from: 0, to: 1, goal: 'principal' });
    assert.equal(cles(await classeur('goal=principal')), '2 1 3 4');
    assert.equal(cles(await classeur('goal=all')), '1 2 3 4');
    await range({ action: 'reset', goal: 'principal' });
  });

  it('donne sa pochette à la reverse, avec ses exemplaires à elle', async () => {
    await regle({ binder: { printings: 'beside' } });
    const vue = await classeur('goal=master');
    assert.equal(cles(vue), '1 1:Reverse 2 2:Reverse');
    assert.deepEqual(vue.slots[0].cards.map((c) => [c.printing ?? null, c.levelQty]), [['Standard', 1], ['Reverse', 2], ['Standard', 1], ['Reverse', 0]]);
    assert.deepEqual(vue.pageMap[0], { page: 1, owned: 3, slots: 4, status: 'partial' });
    assert.equal(cles(await classeur('goal=principal')), '1 2 3 4', 'le set principal ne demande pas de tirage');
    assert.equal(cles(await classeur('goal=master&level=2')), '1 2 3 4', 'au deuxième classeur, une carte = une pochette');
    await regle({ binder: { printings: null } });
  });

  it('se règle classeur par classeur : le second suit le premier tant qu\'on n\'y touche pas', async () => {
    assert.equal((await classeur('level=2')).layout.rows, 2);
    const s = await regle({ binders: { 2: { rows: 3, cols: 3, place: 'Cave' } } });
    assert.deepEqual([s.binder.rows, s.binders[2].rows, s.binders[2].place], [2, 3, 'Cave']);
    assert.equal((await classeur('level=2')).layout.rows, 3);
    assert.equal((await range({ action: 'blank', pocket: 0, level: 2 })).status, 200);
    assert.equal(cles(await classeur('level=2')), '. 1 2 3 4 5 6 7 8');
    assert.equal(cles(await classeur()), '1 2 3 4');
    assert.deepEqual((await regle({ binders: { 2: null } })).binders, {});
    assert.equal((await alice.client.patch(`/api/series/${serie}`, { binders: { 1: {} } })).status, 400);
  });

  it('prend la couleur exacte du vrai classeur', async () => {
    const s = await regle({ theme: '#C0392B', covers: { 2: { theme: '#112233' } } });
    assert.deepEqual([s.theme, s.covers[2].theme], ['#c0392b', '#112233']);
    assert.equal((await alice.client.patch(`/api/series/${serie}`, { theme: '#c03' })).status, 400);
  });

  it('refuse un geste qui ne veut rien dire, sans rien écrire', async () => {
    for (const faux of [{}, { action: 'toString' }, { action: 'move', from: 0 }, { action: 'move', from: -1, to: 2 }, { action: 'lead', count: 99 }, { action: 'blank', pocket: '1' }]) {
      assert.equal((await range(faux)).status, 400, JSON.stringify(faux));
    }
    assert.equal(cles(await classeur()), '1 2 3 4');
    assert.equal(cles(await classeur('rows=2&cols=2', bob)), '1 2 3 4', 'le rangement d\'Alice reste à Alice');
  });

  it('part avec l\'export du classeur, couvertures comprises', async () => {
    await regle({ binder: { sheets: 10 }, binders: { 2: { rows: 4, cols: 4 } } });
    await range({ action: 'move', from: 0, to: 1 });
    const fichier = (await alice.client.get(`/api/binders/${serie}/export`)).data;
    assert.equal((await bob.client.post('/api/binders/import', fichier)).status, 201);
    const s = (await bob.client.get(`/api/series/${serie}`)).data;
    assert.deepEqual([s.binder.sheets, s.binder.place, s.binders[2].rows, s.theme, s.covers[2].theme], [10, 'Salon', 4, '#c0392b', '#112233']);
    assert.equal(cles(await classeur('spread=1', bob)), '2 1 3 4');
  });

  it('règle plusieurs classeurs d\'un coup : leur place, leur format, sans toucher aux pochettes', async () => {
    const regler = (body, qui = alice) => qui.client.patch('/api/series/binders', body);
    const avant = (await alice.client.get(`/api/series/${serie}`)).data;
    const { status, data } = await regler({ binders: [{ id: serie, level: 1 }, { id: serie, level: 2 }, { id: serie, level: 3 }], binder: { place: 'Grenier' } });
    assert.deepEqual([status, data.data.map((b) => [b.level, b.binder.place])], [200, [[1, 'Grenier'], [2, 'Grenier']]], 'la série ne se fait que deux fois');
    const apres = (await alice.client.get(`/api/series/${serie}`)).data;
    assert.deepEqual(apres.binder, { ...avant.binder, place: 'Grenier' });
    assert.equal(apres.binders[2].place, 'Grenier');

    for (const mauvais of [{}, { binders: [], binder: { place: 'x' } }, { binders: [{ id: 'non' }], binder: { place: 'x' } }, { binders: [{ id: serie }], binder: {} }, { binders: [{ id: serie }], binder: { arrangements: {} } }]) {
      assert.equal((await regler(mauvais)).status, 400);
    }
    // Bob suit la même série : son classeur est le sien, celui d'Alice n'a pas bougé.
    assert.equal((await regler({ binders: [{ id: serie }], binder: { place: 'Chez Bob' } }, bob)).status, 200);
    assert.equal((await alice.client.get(`/api/series/${serie}`)).data.binder.place, 'Grenier');
    assert.equal((await regler({ binders: [{ id: 'a'.repeat(24) }], binder: { place: 'x' } })).status, 404);
  });

  it('revient avec la sauvegarde de la collection, sans défaire un rangement fait depuis', async () => {
    const sauvegarde = (await alice.client.get('/api/collection/export')).data;
    const dana = await app.makeUser('dana');
    const recharge = async (mode) => {
      assert.equal((await dana.client.post('/api/collection/import', { payload: sauvegarde, mode })).status, 200);
      return (await dana.client.get(`/api/series/${serie}`)).data;
    };
    const s = await recharge('merge');
    assert.deepEqual([s.tracked, s.runs, s.binder.place, s.binders[2].rows, s.theme], [true, 2, 'Grenier', 4, '#c0392b']);
    assert.equal(cles(await classeur('spread=1', dana)), cles(await classeur('spread=1')));

    await dana.client.patch(`/api/series/${serie}`, { binder: { place: 'Chez Dana' } });
    assert.equal((await recharge('merge')).binder.place, 'Chez Dana');
    assert.equal((await recharge('replace')).binder.place, 'Grenier');
  });
});
