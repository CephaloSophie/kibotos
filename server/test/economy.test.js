import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { col, payloadOf, startServer } from './helpers.js';
import { dayOf, shiftDay } from '../src/modules/economy/domain/days.js';
import { settlePending } from '../src/modules/economy/services/wallet.js';
import { unplacedCount } from '../src/modules/binders/services/binderQuota.js';
import { canonical, fingerprint } from '../src/modules/economy/domain/publicationSchema.js';
import { publicationState } from '../src/modules/economy/services/publication.js';

/*
 * L'économie : publication reçue du back-office, diamants du jour, classeurs
 * à capacité, boutique, scans, dons, et la reprise après un arrêt.
 */

const PETIT = 'a'.repeat(24);
const GRAND = 'b'.repeat(24);
const PACK = 'c'.repeat(24);
const EUROS = 'd'.repeat(24);
const VIP_SEUL = 'e'.repeat(24);

const offre = (id, over = {}) => ({
  id, title: 'Pack', description: '', category: 'PLAN', currency: 'diamonds', audience: 'all', amount: 10,
  maxPerPlayer: null, startsAt: null, endsAt: null, highlight: false, order: 0, products: { android: null, ios: null },
  contents: [{ kind: 'VIP_DAYS', quantity: 7 }], ...over,
});

const REGLAGES = {
  accounts: {
    freeBinders: 1, freeBinderCapacity: 2, freeScansPerDay: 2, vipScansPerDay: null, vipExtraBinders: 1,
    welcome: { diamonds: 5, vipDays: 0, scans: 0 },
  },
  rewards: { enabled: true, days: [10, 20, 30], vipMultiplier: 2 },
  binderModels: [
    { id: PETIT, name: 'Petit', description: '', capacity: 2, priceDiamonds: 8, active: true },
    { id: GRAND, name: 'Grand', description: '', capacity: 100, priceDiamonds: null, active: true },
  ],
  offers: [
    offre(PACK, {
      amount: 10, maxPerPlayer: 1,
      contents: [{ kind: 'VIP_DAYS', quantity: 7 }, { kind: 'SCANS', quantity: 3 }, { kind: 'BINDER', quantity: 1, modelId: GRAND }],
    }),
    offre(EUROS, { currency: 'eur', amount: 499 }),
    offre(VIP_SEUL, { audience: 'vip', amount: 1 }),
  ],
};

let app;
let chef;
let n = 0;
const op = () => `operation-${(n += 1)}`;
const joueur = async (nom) => app.makeUser(nom);
const crediter = (qui, diamonds) => chef.staff.post(`/service/players/${qui.user._id}/grants`, { opId: op(), diamonds, reason: 'essai' });
const portefeuille = (qui) => col.wallets().findOne({ userId: qui.user._id });

/** Une série du catalogue de `cartes` cartes. */
async function serie(code, cartes) {
  const res = await chef.staff.post('/service/series', { categoryId: String(app.category._id), name: `Série ${code}`, setNumber: code });
  app.created.series.push(res.data._id);
  for (let i = 1; i <= cartes; i += 1) await chef.staff.post(`/service/series/${res.data._id}/cards`, { name: `${code} ${i}` });
  assert.equal((await chef.staff.post(`/service/series/${res.data._id}/publish`)).status, 200);
  return res.data._id;
}

before(async () => {
  app = await startServer();
  chef = await app.makeUser('chef', 'superadmin');
});
after(async () => app.stop());

describe('sans publication', () => {
  it('rien ne change pour les joueurs', async () => {
    const zoe = await joueur('zoe');
    const etat = await zoe.client.get('/api/economy');
    assert.equal(etat.data.enabled, false);
    assert.equal(etat.data.binders.max, 3);
    assert.equal(etat.data.scans.limit, null);
    assert.deepEqual(etat.data.offers, []);
    assert.equal((await zoe.client.post('/api/economy/connexion')).data.granted, 0);
    assert.equal((await zoe.client.post('/api/economy/binders', { modelId: PETIT, opId: op(), price: 8 })).status, 404);
  });
});

describe('publication', () => {
  it('se prend en bloc, et seulement vers l\'avant', async () => {
    const payload = payloadOf(REGLAGES);
    const envoi = (revision, p = payload, hash = fingerprint(p)) => chef.staff.put('/service/economy/publication', { revision, hash, payload: p });
    assert.equal((await envoi(5)).data.applied, true);
    assert.equal((await envoi(5)).data.applied, false, 'un renvoi ne fait rien');
    assert.equal((await envoi(5, payloadOf())).status, 409, 'même numéro, autre contenu');
    assert.equal((await envoi(4)).status, 409);
    assert.equal((await envoi(6, payload, 'faux')).status, 400);
    const casse = structuredClone(payload);
    casse.offers[0].contents[2].modelId = 'f'.repeat(24);
    assert.equal((await envoi(6, casse)).status, 400, 'un modèle absent');
    assert.equal(publicationState().revision, 5);
    assert.equal(canonical({ b: 1, a: [{ d: null, c: 2 }] }), '{"a":[{"c":2,"d":null}],"b":1}');
  });
});

describe('diamants du jour', () => {
  it('une fois par jour, même en se reconnectant ou en appelant dix fois', async () => {
    const ana = await joueur('ana');
    const appels = await Promise.all(Array.from({ length: 10 }, () => ana.client.post('/api/economy/connexion')));
    assert.ok(appels.every((r) => r.status === 200), JSON.stringify(appels.map((r) => r.data)));
    assert.equal((await portefeuille(ana)).diamonds, 10);
    await ana.client.login('ana', ana.password);
    assert.equal((await ana.client.post('/api/economy/connexion')).data.granted, 0);
    assert.equal((await portefeuille(ana)).diamonds, 10);
  });

  it('avance dans le cycle, reprend au début après un jour manqué', async () => {
    const eli = await joueur('eli');
    await crediter(eli, 1);
    const veille = async (jour, streak) => col.wallets().updateOne({ userId: eli.user._id }, { $set: { lastDailyDay: jour, streak } });
    const rejouer = async () => {
      await col.walletOps().deleteOne({ userId: eli.user._id, type: 'daily' });
      await col.wallets().updateOne({ userId: eli.user._id }, { $pull: { ops: `quotidien:${dayOf()}` } });
      return (await eli.client.post('/api/economy/connexion')).data.granted;
    };
    await veille(shiftDay(dayOf(), -1), 1);
    assert.equal(await rejouer(), 20);
    await veille(shiftDay(dayOf(), -1), 3);
    assert.equal(await rejouer(), 10, 'le cycle recommence');
    await veille(shiftDay(dayOf(), -2), 2);
    assert.equal(await rejouer(), 10, 'un jour manqué');
    assert.equal((await portefeuille(eli)).streak, 1);
  });

  it('dit ce qui a été reçu, même au joueur devenu VIP ensuite', async () => {
    const mia = await joueur('mia-vip');
    const { granted } = (await mia.client.post('/api/economy/connexion')).data;
    await col.wallets().updateOne({ userId: mia.user._id }, { $set: { vipUntil: new Date(Date.now() + 864e5) } });
    const { daily } = (await mia.client.get('/api/economy')).data;
    assert.equal(daily.amount, granted);
    assert.equal(daily.days[daily.position], granted);
  });

  it('le cadeau d\'inscription va au compte qui s\'inscrit', async () => {
    const c = app.client();
    const res = await c.post('/api/auth/register', { username: 'nouveau', password: 'motdepasse-solide' });
    assert.equal(res.status, 201);
    assert.equal((await c.get('/api/economy')).data.diamonds, 5);
  });
});

describe('classeurs', () => {
  it('place le plus de classeurs possible', () => {
    assert.equal(unplacedCount([], []), 0);
    assert.equal(unplacedCount([null, null], [500, 10, 10]), 1);
    assert.equal(unplacedCount([100, 200], [150, 90]), 0);
    assert.equal(unplacedCount([100, 100], [150, 90]), 1);
    assert.equal(unplacedCount([null, 90], [90, 5000]), 0);
  });

  it('la capacité compte : une grande série demande un grand classeur', async () => {
    const petite = await serie('PTE', 2);
    const grande = await serie('GDE', 3);
    const lou = await joueur('lou');
    const suivre = (id, body = { tracked: true }) => lou.client.patch(`/api/series/${id}`, body);

    const refus = await suivre(grande);
    assert.equal(refus.status, 409);
    assert.match(refus.data.error, /ne contient 3 cartes/);
    assert.equal((await suivre(petite)).status, 200);
    assert.equal((await suivre(petite, { runs: 2 })).status, 409, 'un seul classeur');

    await crediter(lou, 20);
    assert.equal((await lou.client.post('/api/economy/binders', { modelId: PETIT, opId: op(), price: 7 })).data.code, 'prix-change');
    const geste = { modelId: PETIT, opId: op(), price: 8 };
    assert.equal((await lou.client.post('/api/economy/binders', geste)).status, 201);
    assert.equal((await lou.client.post('/api/economy/binders', geste)).status, 200, 'le même geste, rejoué');
    const w = await portefeuille(lou);
    assert.equal(w.diamonds, 12);
    assert.equal(w.binders.length, 1);

    assert.equal((await suivre(petite, { runs: 2 })).status, 200);
    assert.equal((await suivre(grande)).status, 409, 'toujours trop petit');
    assert.equal((await lou.client.post('/api/economy/purchases', { offerId: PACK, opId: op(), price: 10 })).status, 201);
    assert.equal((await suivre(grande)).status, 200, 'le grand classeur du pack');
  });

  it('une carte de plus ne fait pas déborder une série privée de son classeur', async () => {
    const max = await joueur('max');
    const s = await max.client.post('/api/series/custom', { name: 'À moi' });
    assert.equal(s.data.tracked, true, JSON.stringify(s.data));
    const carte = () => max.client.post(`/api/series/${s.data._id}/cards`, { name: 'Libre' });
    assert.equal((await carte()).status, 201);
    assert.equal((await carte()).status, 201);
    assert.equal((await carte()).status, 409, 'le classeur gratuit tient deux cartes');
    assert.equal((await max.client.patch(`/api/series/${s.data._id}`, { tracked: false })).status, 200);
    assert.equal((await carte()).status, 201, 'hors classeur, la série grandit');
  });
});

describe('boutique', () => {
  it('livre tout le pack en une fois, et respecte la limite par joueur', async () => {
    const mia = await joueur('mia');
    const acheter = (opId = op()) => mia.client.post('/api/economy/purchases', { offerId: PACK, opId, price: 10 });
    const refus = await acheter();
    assert.equal(refus.data.code, 'diamants-insuffisants');
    await crediter(mia, 25);
    const res = await acheter();
    assert.equal(res.status, 201, JSON.stringify(res.data));
    assert.equal(res.data.diamonds, 15);
    assert.equal(res.data.vip.active, true);
    assert.equal(res.data.scans.credits, 3);
    assert.equal((await acheter()).data.code, 'limite-offre');
    assert.equal((await portefeuille(mia)).diamonds, 15);
  });

  it('un achat dont la réponse s\'est perdue n\'est ni refusé ni repayé, même si l\'offre a changé', async () => {
    const noa = await joueur('noa');
    await crediter(noa, 25);
    const opId = op();
    const acheter = (price) => noa.client.post('/api/economy/purchases', { offerId: PACK, opId, price });
    assert.equal((await acheter(10)).status, 201);
    const encore = await acheter(999);
    assert.ok(encore.status < 300, JSON.stringify(encore.data));
    assert.equal((await portefeuille(noa)).diamonds, 15);
  });

  it('dix achats simultanés n\'en paient qu\'un', async () => {
    const leo = await joueur('leo');
    await crediter(leo, 1000);
    const res = await Promise.all(Array.from({ length: 10 }, () => leo.client.post('/api/economy/purchases', { offerId: PACK, opId: op(), price: 10 })));
    assert.equal(res.filter((r) => r.status === 201).length, 1);
    const w = await portefeuille(leo);
    assert.equal(w.diamonds, 990);
    assert.equal(w.binders.length, 1);
  });

  it('prolonge un VIP en cours au lieu de le remplacer', async () => {
    const ida = await joueur('ida');
    const don = () => chef.staff.post(`/service/players/${ida.user._id}/grants`, { opId: op(), vipDays: 10, reason: 'essai' });
    await don(); await don();
    const jours = ((await portefeuille(ida)).vipUntil - Date.now()) / 86_400_000;
    assert.ok(jours > 19.8 && jours < 20.2, String(jours));
  });

  it('ne montre ni l\'euro ni les offres des autres, et les refuse', async () => {
    const tom = await joueur('tom');
    await crediter(tom, 50);
    const vues = (await tom.client.get('/api/economy')).data.offers.map((o) => o.id);
    assert.deepEqual(vues, [PACK]);
    assert.equal((await tom.client.post('/api/economy/purchases', { offerId: EUROS, opId: op(), price: 499 })).data.code, 'paiement-store');
    assert.equal((await tom.client.post('/api/economy/purchases', { offerId: VIP_SEUL, opId: op(), price: 1 })).status, 403);
  });

  it('le même identifiant pour autre chose est refusé', async () => {
    const kim = await joueur('kim');
    await crediter(kim, 100);
    const opId = op();
    assert.equal((await kim.client.post('/api/economy/binders', { modelId: PETIT, opId, price: 8 })).status, 201);
    assert.equal((await kim.client.post('/api/economy/purchases', { offerId: PACK, opId, price: 10 })).data.code, 'operation-differente');
  });
});

describe('scans', () => {
  it('la limite du jour, puis les scans achetés, jamais deux fois le même', async () => {
    const sam = await joueur('sam');
    const scan = (scanId = op()) => sam.client.post('/api/economy/scans', { scanId });
    const premiers = await Promise.all([scan('scan-un-00'), scan('scan-un-00'), scan('scan-deux')]);
    assert.ok(premiers.every((r) => r.status === 200), JSON.stringify(premiers.map((r) => r.data)));
    assert.equal((await sam.client.get('/api/economy/scans')).data.used, 2);
    assert.equal((await scan()).data.code, 'limite-scans');
    await chef.staff.post(`/service/players/${sam.user._id}/grants`, { opId: op(), scans: 1, reason: 'essai' });
    assert.equal((await scan('scan-achete')).data.credits, 0);
    assert.equal((await scan('scan-achete')).status, 200, 'renvoyé après une coupure');
    assert.equal((await scan()).status, 409);
    const jour = await col.scanDays().findOne({ userId: sam.user._id });
    assert.ok(jour.expiresAt instanceof Date);
  });

  it('zéro par jour, c\'est zéro', async () => {
    await app.publish(chef.staff, { ...REGLAGES, accounts: { ...REGLAGES.accounts, freeScansPerDay: 0 } });
    const nul = await joueur('nul');
    assert.equal((await nul.client.post('/api/economy/scans', { scanId: op() })).status, 409);
    await app.publish(chef.staff, REGLAGES);
  });
});

describe('dons et reprise', () => {
  it('un don exige un motif, se rejoue sans doubler et reste au journal', async () => {
    const pia = await joueur('pia');
    const url = `/service/players/${pia.user._id}/grants`;
    assert.equal((await chef.staff.post(url, { opId: op(), diamonds: 5 })).status, 400);
    const don = { opId: op(), diamonds: 5, reason: 'Merci' };
    assert.equal((await chef.staff.post(url, don)).status, 201);
    assert.equal((await chef.staff.post(url, don)).data.replayed, true);
    assert.equal((await portefeuille(pia)).diamonds, 5);
    assert.equal(await col.auditLogs().countDocuments({ action: 'player.grant', 'target.id': pia.user._id }), 1);
    assert.equal((await chef.staff.post(url, { opId: op(), diamonds: -9, reason: 'Correction' })).status, 409, 'jamais sous zéro');
  });

  it('après un arrêt : confirme ce qui a été appliqué, abandonne le reste', async () => {
    const rex = await joueur('rex');
    await crediter(rex, 7);
    const ligne = { userId: rex.user._id, type: 'grant', key: 'k', label: 'x', status: 'pending', at: new Date(0),
      effect: { diamonds: 7, vipDays: 0, scans: 0, binders: [], offerId: null, maxPerPlayer: null, daily: null } };
    await col.walletOps().insertMany([{ ...ligne, opId: 'coupee-apres' }, { ...ligne, opId: 'coupee-avant' }]);
    await col.wallets().updateOne({ userId: rex.user._id }, { $push: { ops: 'coupee-apres' } });
    assert.deepEqual(await settlePending(), { done: 1, abandoned: 1 });
    assert.equal((await portefeuille(rex)).diamonds, 7, 'rien n\'est rejoué');
  });

  it('les chiffres du jour suivent', async () => {
    const jours = await chef.staff.get('/service/economy/days');
    assert.equal(jours.data.data.length, 30);
    const auj = jours.data.data.at(-1);
    assert.equal(auj.day, dayOf());
    assert.ok(auj.purchases >= 4 && auj.scans >= 3 && auj.connections >= 2, JSON.stringify(auj));
  });
});
