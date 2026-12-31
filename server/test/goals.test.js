import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ObjectId } from 'mongodb';
import { col, startServer } from './helpers.js';

const { countGoals, parseGoals } = await import('../src/modules/series/domain/goals.js');
const { parseRanges } = await import('../src/modules/series/domain/goalRanges.js');
const { buildGoalStats, goalsForUser } = await import('../src/modules/series/domain/goalProgress.js');
const { assignVersions, countPrintings, splitCopies } = await import('../src/modules/collection/domain/printings.js');
const { migrateGoals } = await import('../src/bootstrap/migrations/migrateGoals.js');

/*
 * Objectifs d'une série : set principal, master set, master ultra set. Quelles
 * cartes, quels tirages, et où en est chaque collectionneur.
 */

let app;
let chef;
let alice;
let bob;
let contrib;
let serie;
const cartes = []; // 6 cartes : 1 à 4 au set, 5 et 6 secrètes ; 1 et 2 ont une reverse, 2 un tampon

const VERSIONS = [
  ['Standard', 'Reverse'], ['Standard', 'Reverse', 'Tampon'], ['Standard'], ['Standard'], ['Standard'], ['Standard'],
];
const OBJECTIFS = [
  { key: 'principal', cards: '1-4', versions: null, note: 'Le set imprimé' },
  { key: 'master', cards: '*', versions: ['Standard', 'Reverse'], note: null },
  { key: 'ultra', cards: '*', versions: '*', note: null },
];

const fiche = async (who) => (await who.client.get(`/api/series/${serie}`)).data;
const objectif = async (who, key) => (await fiche(who)).goals.find((g) => g.key === key);
const ajoute = (who, i, version, delta = 1) => who.client.post(`/api/collection/cards/${cartes[i - 1]}/increment`, { delta, ...(version ? { version } : {}) });
const chiffres = ({ cards, total, owned, missing, completion }) => ({ cards, total, owned, missing, completion });

before(async () => {
  app = await startServer();
  chef = await app.makeUser('chef', 'superadmin');
  alice = await app.makeUser('alice');
  bob = await app.makeUser('bob');
  contrib = await app.makeUser('contrib', 'editor');
  const s = await chef.staff.post('/service/series', {
    categoryId: String(app.category._id), name: 'Six cartes', setNumber: 'SIX', language: 'FR', printedTotal: 4,
  });
  assert.equal(s.status, 201, JSON.stringify(s.data));
  serie = s.data._id;
  app.created.series.push(serie);
  for (let i = 1; i <= 6; i += 1) {
    const c = await chef.staff.post(`/service/series/${serie}/cards`, { name: `Carte ${i}`, number: `00${i}/004`, versions: VERSIONS[i - 1] });
    assert.equal(c.status, 201);
    cartes.push(c.data._id);
  }
  assert.equal((await chef.staff.post(`/service/series/${serie}/publish`)).status, 200);
});
after(async () => { await app.stop(); });

describe('objectifs d\'une série', () => {
  it('lit et range les positions, et refuse ce qui n\'en est pas', () => {
    assert.deepEqual(parseRanges('141, 1 – 103 ;102-110'), [[1, 110], [141, 141]]);
    for (const faux of ['', 'abc', '5-2', '0', '1--3', '1-100000']) assert.throws(() => parseRanges(faux), { status: 400 }, faux);
    assert.throws(() => parseGoals([{ key: 'geant', cards: '*' }]), { status: 400 });
    assert.throws(() => parseGoals([{ key: 'master', cards: '*' }, { key: 'master', cards: '1' }]), { status: 400 });
    assert.deepEqual(parseGoals(null), []);
  });

  it('sans objectif, une série reste ce qu\'elle était', async () => {
    const s = await fiche(alice);
    assert.deepEqual([s.goals, s.goal, s.totalCards], [[], null, 6]);
    assert.equal((await alice.client.get(`/api/series/${serie}/cards?goal=master`)).status, 400);
    assert.equal((await alice.client.patch(`/api/series/${serie}`, { goal: 'master' })).status, 400);
  });

  it('se règle dans le back-office, avec ses droits et son journal', async () => {
    const vide = await chef.staff.patch(`/service/series/${serie}`, { goals: [{ key: 'principal', cards: '90-99' }] });
    assert.equal(vide.status, 400);
    assert.match(vide.data.error, /aucune carte/);
    assert.equal((await contrib.staff.patch(`/service/series/${serie}`, { goals: OBJECTIFS })).status, 403, 'série publiée : super administrateur seulement');
    assert.equal((await alice.client.patch(`/api/series/${serie}`, { goals: OBJECTIFS })).status, 400);

    const ok = await chef.staff.patch(`/service/series/${serie}`, { goals: OBJECTIFS });
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    assert.deepEqual(ok.data.goals, OBJECTIFS);
    assert.deepEqual(ok.data.goalCounts, { principal: { cards: 4, total: 4 }, master: { cards: 6, total: 8 }, ultra: { cards: 6, total: 9 } });
    const log = await col.auditLogs().find({ action: 'series.update' }).sort({ _id: -1 }).limit(1).next();
    assert.ok(log.changes.some((c) => c.field === 'goals'));

    // L'éditeur du back-office reçoit toutes les cartes en bref, tirages compris.
    const pour = (await chef.staff.get(`/service/series/${serie}/goals`)).data;
    assert.deepEqual([pour.goals.length, pour.counts.master, pour.cards.length], [3, { cards: 6, total: 8 }, 6]);
    assert.deepEqual(pour.cards[1], { index: 2, number: '002/004', name: 'Carte 2', rarity: null, versions: VERSIONS[1] });
  });

  it('compte la progression de chacun, sans toucher aux compteurs de la série', async () => {
    assert.equal((await ajoute(alice, 1)).status, 200);
    await ajoute(alice, 2, null, 2); // deux exemplaires sans tirage précisé : pas de reverse inventée
    await ajoute(alice, 5);
    const s = await fiche(alice);
    assert.deepEqual([s.stats.ownedDistinct, s.stats.ownedQty, s.stats.missing], [3, 4, 3]);
    assert.deepEqual(chiffres(s.goals[0]), { cards: 4, total: 4, owned: 2, missing: 2, completion: 50 });
    assert.deepEqual(chiffres(s.goals[1]), { cards: 6, total: 8, owned: 3, missing: 5, completion: 37.5 });
    assert.deepEqual(chiffres(s.goals[2]), { cards: 6, total: 9, owned: 3, missing: 6, completion: 33.3 });
    assert.equal(s.goals[0].levels[1].owned, 1, 'au classeur 2 : la seule carte détenue deux fois');
    assert.equal((await objectif(bob, 'master')).owned, 0);
  });

  it('dit qu\'un exemplaire est une reverse, ou en ajoute une', async () => {
    const dit = await alice.client.patch(`/api/collection/cards/${cartes[1]}`, { versions: { Reverse: 1 } });
    assert.equal(dit.status, 200, JSON.stringify(dit.data));
    assert.equal(dit.data.quantity, 2, 'aucun exemplaire de plus');
    assert.equal((await objectif(alice, 'master')).owned, 4);

    await ajoute(alice, 1, 'Reverse');
    assert.equal((await objectif(alice, 'master')).owned, 5);
    assert.equal((await objectif(alice, 'principal')).owned, 2, 'le set principal ne compte pas les tirages');

    // Refusé, sans rien écrire : trop d'exemplaires, ou un tirage que la carte n'a pas.
    assert.equal((await alice.client.patch(`/api/collection/cards/${cartes[1]}`, { versions: { Reverse: 3 } })).status, 400);
    assert.equal((await alice.client.patch(`/api/collection/cards/${cartes[1]}`, { versions: { Doré: 1 } })).status, 400);
    assert.equal((await ajoute(alice, 3, 'Reverse')).status, 400);
    assert.equal((await alice.client.post('/api/collection/batches', { lines: [{ cardId: cartes[2], version: 'Reverse' }] })).status, 400);
    assert.equal(await col.items().countDocuments({ userId: alice.user._id, cardId: new ObjectId(cartes[2]) }), 0);
  });

  it('un lot retient le tirage de chaque ligne, une correction le garde', async () => {
    const carte = `/api/collection/cards/${cartes[1]}`;
    const reverses = async () => (await alice.client.get(carte)).data.copies.filter((c) => c.version === 'Reverse').length;
    const avant = await reverses();
    const lot = await alice.client.post('/api/collection/batches', {
      lines: [{ cardId: cartes[1], quantity: 1 }, { cardId: cartes[1], quantity: 1, version: 'Reverse' }],
    });
    assert.equal(lot.status, 201, JSON.stringify(lot.data));
    assert.deepEqual(lot.data.lines.map((l) => l.version ?? null), [null, 'Reverse']);
    assert.equal(await reverses(), avant + 1);

    const id = lot.data._id ?? lot.data.batch?._id;
    const ligne = lot.data.lines[1]._id;
    const deux = await alice.client.patch(`/api/collection/batches/${id}/lines/${ligne}`, { quantity: 2 });
    assert.equal(deux.status, 200, JSON.stringify(deux.data));
    assert.equal(await reverses(), avant + 2, 'un exemplaire de plus sur la ligne est une reverse aussi');

    assert.equal((await alice.client.del(`/api/collection/batches/${id}`)).status, 200);
    assert.equal(await reverses(), avant, 'annuler le lot retire ses reverses, et elles seules');
  });

  it('céder un exemplaire garde la reverse tant qu\'il reste un double', async () => {
    await ajoute(alice, 2); // Standard ×2, Reverse ×1
    await ajoute(alice, 2, null, -1);
    const reste = await alice.client.get(`/api/collection/cards/${cartes[1]}`);
    assert.equal(reste.data.quantity, 2);
    assert.equal(reste.data.copies.filter((c) => c.version === 'Reverse').length, 1);
    // Les deux partent, puis l'annulation rend exactement l'état d'avant, reverse comprise.
    const don = await alice.client.post('/api/movements', { kind: 'gift', outCardId: cartes[1], quantity: 2 });
    assert.equal(don.status, 201, JSON.stringify(don.data));
    assert.equal((await objectif(alice, 'master')).owned, 3);
    const annule = await alice.client.del(`/api/movements/${don.data._id}`);
    assert.equal(annule.status, 200, JSON.stringify(annule.data));
    assert.equal((await objectif(alice, 'master')).owned, 5);
  });

  it('échange le tirage qu\'on désigne, et l\'annulation le rend', async () => {
    const lea = await app.makeUser('lea-tirages');
    const tenus = async (n) => (await lea.client.get(`/api/collection/cards/${cartes[n]}`)).data.copies.map((c) => c.version ?? 'Standard').sort();
    await lea.client.post('/api/collection/batches', {
      lines: [{ cardId: cartes[1], quantity: 1, version: 'Reverse' }, { cardId: cartes[1], quantity: 2 }, { cardId: cartes[0], quantity: 1, version: 'Reverse' }],
    });
    const echange = (body) => lea.client.post('/api/movements', { kind: 'trade', outCardId: cartes[1], inCardId: cartes[0], ...body });

    assert.equal((await echange({ outVersion: 'Reverse', quantity: 2 })).status, 400, 'une seule reverse');
    assert.equal((await echange({ outVersion: 'Dorée' })).status, 400, 'tirage inconnu');
    assert.deepEqual(await tenus(1), ['Reverse', 'Standard', 'Standard'], 'un refus ne retire rien');

    const fait = await echange({ outVersion: 'Reverse', inVersion: 'Reverse' });
    assert.equal(fait.status, 201, JSON.stringify(fait.data));
    assert.deepEqual([fait.data.out.versions, fait.data.in.versions], [['Reverse'], ['Reverse']]);
    assert.deepEqual([await tenus(1), await tenus(0)], [['Standard', 'Standard'], ['Reverse', 'Reverse']]);

    assert.equal((await lea.client.del(`/api/movements/${fait.data._id}`)).status, 200);
    assert.deepEqual([await tenus(1), await tenus(0)], [['Reverse', 'Standard', 'Standard'], ['Reverse']]);
  });

  it('filtre les cartes et leurs compteurs, tirages manquants compris', async () => {
    const liste = async (q) => (await alice.client.get(`/api/series/${serie}/cards?${q}`)).data;
    assert.equal((await liste('goal=principal')).meta.total, 4);
    assert.deepEqual((await liste('goal=principal&filter=missing')).data.map((c) => c.index), [3, 4]);
    const ultra = await liste('goal=ultra&filter=missing');
    assert.deepEqual(ultra.data.map((c) => [c.index, c.goalMissing]), [[2, ['Tampon']], [3, []], [4, []], [6, []]]);
    assert.equal((await liste('filter=missing')).meta.total, 3, 'sans objectif : comme avant');

    const n = (await alice.client.get(`/api/series/${serie}/counts?goal=ultra`)).data;
    assert.deepEqual([n.all, n.owned, n.missing, n.incomplete, n.goalOwned, n.goalTotal], [6, 3, 4, 1, 5, 9]);
    assert.equal((await alice.client.get(`/api/series/${serie}/counts`)).data.missing, 3);
  });

  it('range le classeur de l\'objectif poursuivi', async () => {
    const classeur = async (q) => (await alice.client.get(`/api/series/${serie}/binder?rows=2&cols=2&${q}`)).data;
    assert.deepEqual([(await classeur('')).total, (await classeur('')).pages], [6, 2]);
    assert.equal((await alice.client.patch(`/api/series/${serie}`, { goal: 'principal' })).data.goal, 'principal');
    const choisi = await classeur('');
    assert.deepEqual([choisi.goal, choisi.total, choisi.pages, choisi.pageStats.partial], ['principal', 4, 1, 1]);
    assert.equal((await classeur('goal=all')).total, 6);
    assert.match((await classeur('find=5')).notice, /objectif/);
    assert.equal((await fiche(bob)).goal, null, 'le choix d\'Alice reste à Alice');
  });

  it('ne dit une page complète que s\'il n\'y reste rien à trouver', async () => {
    // Deux cartes par page : la première page a les cartes 1 et 2, détenues ; il manque le tampon de la 2.
    const classeur = async (q) => (await alice.client.get(`/api/series/${serie}/binder?rows=1&cols=2&spread=1&${q}`)).data;
    const page1 = async (goal) => (await classeur(`goal=${goal}`)).pageMap[0];
    assert.deepEqual(await page1('master'), { page: 1, owned: 2, slots: 2, status: 'complete' });
    assert.deepEqual(await page1('ultra'), { page: 1, owned: 2, incomplete: 1, slots: 2, status: 'partial' });
    assert.equal((await page1('all')).status, 'complete', 'toute la série : une carte détenue suffit');
    assert.equal((await classeur('goal=ultra&page=2&seek=missing&from=2&dir=prev')).found.index, 2, 'le saut vers une manquante trouve le tampon');
    assert.equal((await classeur('goal=master&page=2&seek=missing&from=2&dir=prev')).found, null);
  });

  it('rend la reverse d\'une perte annulée au pointage', async () => {
    const eve = await app.makeUser('eve');
    assert.equal((await ajoute(eve, 1, 'Reverse')).status, 200);
    const { _id, lines } = (await eve.client.post('/api/inventory/sessions', { scope: 'all', seriesId: serie })).data;
    await eve.client.patch(`/api/inventory/sessions/${_id}/lines/${lines[0]._id}`, { counted: 0 });
    assert.equal((await eve.client.post(`/api/inventory/sessions/${_id}/close`, { apply: true })).status, 200);
    assert.equal((await objectif(eve, 'master')).owned, 0);

    const perte = await col.movements().findOne({ userId: eve.user._id, kind: 'loss' });
    assert.equal((await eve.client.del(`/api/movements/${perte._id}`)).status, 200);
    const item = await col.items().findOne({ userId: eve.user._id });
    assert.deepEqual(item.copies.map((c) => c.version), ['Reverse']);
  });

  it('part avec le deck du téléphone, l\'export de la série et la sauvegarde', async () => {
    const deck = (await alice.client.get(`/api/v1/series/${serie}/deck`)).data;
    assert.deepEqual([deck.series.goal, deck.series.goals.length, deck.cards.length], ['principal', 3, 6]);
    assert.deepEqual(deck.cards[1].goals, [{ k: 'principal' }, { k: 'master', v: ['Standard', 'Reverse'] }, { k: 'ultra', v: ['Standard', 'Reverse', 'Tampon'] }]);
    assert.deepEqual(deck.cards[1].held, { Standard: 1, Reverse: 1 });
    assert.deepEqual((await alice.client.get(`/api/series/${serie}/export`)).data.series.goals, OBJECTIFS);

    const avant = await objectif(alice, 'ultra');
    const sauvegarde = (await alice.client.get('/api/collection/export')).data;
    const carol = await app.makeUser('carol');
    const reprise = await carol.client.post('/api/collection/import', sauvegarde);
    assert.ok([200, 201].includes(reprise.status), JSON.stringify(reprise.data));
    assert.deepEqual(await objectif(carol, 'ultra'), avant, 'les tirages déclarés reviennent');

    const classeur = (await alice.client.get(`/api/binders/${serie}/export`)).data;
    assert.equal(classeur.settings.goal, 'principal');
    const dan = await app.makeUser('dan');
    assert.equal((await dan.client.post('/api/binders/import', classeur)).status, 201);
    assert.deepEqual(chiffres(await objectif(dan, 'ultra')), chiffres(avant));
    assert.equal((await fiche(dan)).goal, 'principal');
  });

  it('suit le catalogue : une carte ajoutée entre dans l\'objectif, un objectif retiré disparaît', async () => {
    const c = await chef.staff.post(`/service/series/${serie}/cards`, { name: 'Carte 7', versions: ['Standard', 'Reverse'] });
    assert.equal(c.status, 201);
    assert.deepEqual([(await objectif(alice, 'master')).total, (await objectif(alice, 'principal')).total], [10, 4]);
    // Un tirage corrigé sur une carte change les totaux de tous, sans attendre une autre écriture.
    assert.equal((await chef.staff.patch(`/service/series/cards/${cartes[2]}`, { versions: ['Standard', 'Reverse'] })).status, 200);
    assert.equal((await objectif(alice, 'master')).total, 11);

    assert.equal((await chef.staff.patch(`/service/series/${serie}`, { goals: [OBJECTIFS[1]] })).status, 200);
    const s = await fiche(alice);
    assert.deepEqual([s.goals.map((g) => g.key), s.goal], [['master'], null], 'l\'objectif d\'Alice n\'existe plus : toute la série');
    assert.equal((await alice.client.get(`/api/series/${serie}/binder`)).data.goal, null);

    assert.equal((await chef.staff.patch(`/service/series/${serie}`, { goals: null })).status, 200);
    assert.deepEqual((await fiche(alice)).goals, []);
    assert.equal((await fiche(alice)).stats.ownedDistinct, 3, 'la collection n\'a pas bougé');
    assert.equal(await col.cards().countDocuments({ seriesId: new ObjectId(serie), 'goals.0': { $exists: true } }), 0);
  });

  it('appartient au propriétaire sur une série privée', async () => {
    const mienne = (await alice.client.post('/api/series/custom', { name: 'À moi' })).data._id;
    await alice.client.post(`/api/series/${mienne}/cards`, { name: 'Une', versions: ['Standard', 'Reverse'] });
    const ok = await alice.client.patch(`/api/series/${mienne}`, { goals: [{ key: 'master', cards: '*', versions: '*' }], goal: 'master' });
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    assert.deepEqual([ok.data.goal, ok.data.goals[0].total], ['master', 2]);
    assert.equal((await bob.client.patch(`/api/series/${mienne}`, { goals: [] })).status, 404);
  });
});

describe('objectifs de Règne Delta et de 30ᵉ Anniversaire (2.7.0)', () => {
  const importe = async (series, cards) => {
    const res = await chef.staff.post('/service/series/import', { series, cards, categoryId: String(app.category._id) });
    assert.ok([200, 201].includes(res.status), JSON.stringify(res.data).slice(0, 300));
    const doc = await col.series().findOne({ ownerId: null, setNumber: series.setNumber });
    app.created.series.push(String(doc._id));
    return doc._id;
  };

  it('les donne une seule fois, avec les nombres des listes publiées', async () => {
    const donnees = JSON.parse(await readFile(new URL('../../data/serie-103.json', import.meta.url), 'utf8'));
    assert.deepEqual(countGoals(parseGoals(donnees.series.goals), donnees.cards), {
      principal: { cards: 103, total: 103 }, master: { cards: 141, total: 228 }, ultra: { cards: 141, total: 234 },
    });
    // La base d'avant : ni objectifs, ni date, ni illustrateur sur les trois cartes dorées.
    const { goals, releaseDate, ...avant } = donnees.series;
    const delta = await importe(avant, donnees.cards.map((c) => ({ ...c, illustrator: [132, 133, 134].includes(c.index) ? '—' : c.illustrator })));
    const trente = await importe({ setNumber: '30C', code: '30C', name: '30ᵉ Anniversaire', language: 'FR', printedTotal: 128 }, [
      ...Array.from({ length: 158 }, (_, i) => ({ index: i + 1, number: `${String(i + 1).padStart(3, '0')}/128`, name: `N ${i + 1}` })),
      ...Array.from({ length: 33 }, (_, i) => ({ index: 159 + i, number: `X${i + 1}`, name: `Hors série ${i + 1}` })),
    ]);

    assert.equal((await migrateGoals()).series.length, 2);
    const d = await col.series().findOne({ _id: delta });
    assert.deepEqual(d.goalCounts, { principal: { cards: 103, total: 103 }, master: { cards: 141, total: 228 }, ultra: { cards: 141, total: 234 } });
    assert.equal(d.releaseDate.toISOString().slice(0, 10), '2026-11-06');
    assert.equal((await col.cards().findOne({ seriesId: delta, index: 133 })).illustrator, '5ban Graphics');
    const t = await col.series().findOne({ _id: trente });
    assert.deepEqual(t.goalCounts, { principal: { cards: 128, total: 128 }, master: { cards: 158, total: 158 }, ultra: { cards: 191, total: 191 } });

    // Changés ensuite dans le back-office : une nouvelle passe n'y touche plus.
    await chef.staff.patch(`/service/series/${delta}`, { goals: null });
    assert.deepEqual((await migrateGoals()).series, []);
    assert.deepEqual((await col.series().findOne({ _id: delta })).goals, []);
  });
});

describe('règles pures des objectifs et des tirages', () => {
  const JOUR = (n) => new Date(Date.UTC(2026, 11, n));
  const exemplaires = (...versions) => versions.map((version, i) => ({ acquiredAt: JOUR(i + 1), version }));
  const carte = { name: 'Pikachu', versions: ['Standard', 'Reverse'] };

  it('un exemplaire dont on n\'a rien dit est la carte ordinaire', () => {
    assert.deepEqual(countPrintings(exemplaires(null, undefined, 'Reverse'), carte.versions), { Standard: 2, Reverse: 1 });
    assert.deepEqual(countPrintings(exemplaires(null), []), {}, 'une carte sans tirages connus n\'en compte aucun');
  });

  it('on cède d\'abord un tirage en double, le plus récent', () => {
    const { kept, removed } = splitCopies(exemplaires(null, 'Standard', 'Reverse'), carte.versions, 1);
    assert.deepEqual([removed.map((c) => c.version), kept.map((c) => c.version)], [['Standard'], [null, 'Reverse']]);
    assert.deepEqual(splitCopies(exemplaires(null, null, null), [], 2).kept.map((c) => c.acquiredAt), [JOUR(1)], 'sans tirage : les plus récents');
  });

  it('dire « une reverse » change un exemplaire, pas leur nombre', () => {
    const range = (n) => countPrintings(assignVersions(exemplaires(null, null, 'Reverse'), carte, { Reverse: n }), carte.versions);
    assert.deepEqual([range(0), range(1), range(3)], [{ Standard: 3 }, { Standard: 2, Reverse: 1 }, { Reverse: 3 }]);
    assert.throws(() => range(4), { status: 400 });
  });

  it('compte une progression à partir de ce qui est détenu', () => {
    const serie = { goals: parseGoals(OBJECTIFS), goalCounts: { principal: { cards: 4, total: 4 }, master: { cards: 6, total: 8 }, ultra: { cards: 6, total: 9 } } };
    const { master } = buildGoalStats(serie, [{ goal: 'master', q: 1, held: 1, cards: 2 }, { goal: 'master', q: 3, held: 2, cards: 1 }]);
    assert.deepEqual(chiffres(master), { cards: 6, total: 8, owned: 4, missing: 4, completion: 50 });
    assert.deepEqual(master.levels.map((l) => [l.owned, l.total]), [[4, 8], [1, 6], [1, 6]], 'les tirages ne comptent que dans le premier classeur');
    // Un objectif redéfini ne garde pas l'ancienne progression.
    const change = { ...serie, goalCounts: { ...serie.goalCounts, master: { cards: 6, total: 7 } } };
    assert.equal(goalsForUser(change, { goals: { master } }).find((g) => g.key === 'master').owned, 0);
  });
});
