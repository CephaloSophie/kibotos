import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startStack, type Stack } from './support/startStack.js';
import type { ApiClient } from './support/ApiClient.js';

let stack: Stack;
let api: ApiClient;
before(async () => { stack = await startStack(); api = (await stack.member('chef')).api; });
after(async () => { await stack.stop(); });

const offerOf = (over: object = {}) => ({
  title: 'Plan', category: 'PLAN', currency: 'diamonds', amount: 40, contents: [{ kind: 'VIP_DAYS', quantity: 7 }], ...over,
});

test('avant tout enregistrement, la limite vient de Kibôtos', async () => {
  const { data } = await api.get('/api/accounts');
  assert.equal(data.version, 0);
  assert.equal(data.value.freeBinders, 3);
});

test('du réglage au joueur : diamants de connexion, classeur converti, plan acheté', async () => {
  const accounts = (await api.get('/api/accounts')).data;
  const saved = await api.put('/api/accounts', { version: 0, value: { ...accounts.value, freeBinders: 1, freeScansPerDay: 10, vipScansPerDay: 50 } });
  assert.equal(saved.status, 200);
  assert.equal((await api.put('/api/rewards', { version: 0, value: { enabled: true, days: [100, 5], vipMultiplier: 2 } })).status, 200);
  const model = await api.post('/api/binders', { name: 'Petit', capacity: 50, priceDiamonds: 30 });
  assert.equal(model.status, 201);
  const offer = await api.post('/api/offers', offerOf({ contents: [{ kind: 'VIP_DAYS', quantity: 7 }, { kind: 'BINDER', quantity: 1, modelId: model.data._id }] }));
  assert.equal(offer.status, 201);
  assert.equal(offer.data.status, 'draft');

  const player = (await stack.kibotos.makeUser('joueuse')).client;
  assert.deepEqual((await player.get('/api/economy')).data.offers, [], 'un brouillon ne se voit pas');
  assert.equal((await api.post(`/api/offers/${offer.data._id}/status`, { status: 'active' })).status, 200);
  assert.equal((await api.get('/api/publication')).data.status, 'sent');

  const daily = await player.post('/api/economy/connexion');
  assert.equal(daily.data.state.diamonds, 100);
  assert.equal((await player.post('/api/economy/binders', { modelId: model.data._id, opId: 'conversion-1', price: 30 })).status, 201);
  assert.equal((await player.post('/api/economy/purchases', { offerId: offer.data._id, opId: 'achat-0001', price: 40 })).status, 201);
  const { data } = await player.get('/api/economy');
  assert.equal(data.diamonds, 30);
  assert.equal(data.vip.active, true);
  assert.equal(data.binders.max, 3);
  assert.equal(data.scans.limit, 50);
});

test('deux membres n\'écrasent pas le même réglage', async () => {
  const { data } = await api.get('/api/rewards');
  assert.equal((await api.put('/api/rewards', { version: data.version, value: data.value })).status, 200);
  const late = await api.put('/api/rewards', { version: data.version, value: { ...data.value, enabled: false } });
  assert.equal(late.status, 409);
  assert.equal(late.data.code, 'version-depassee');
});

test('une offre incohérente est refusée avec son champ', async () => {
  const cases = [
    offerOf({ contents: [] }),
    offerOf({ contents: [{ kind: 'BINDER', quantity: 1 }] }),
    offerOf({ contents: [{ kind: 'BINDER', quantity: 1, modelId: 'a'.repeat(24) }] }),
    offerOf({ contents: [{ kind: 'DIAMONDS', quantity: 10 }] }),
    offerOf({ amount: 1.5 }),
    offerOf({ startsAt: '2026-02-02', endsAt: '2026-01-01' }),
  ];
  for (const body of cases) assert.equal((await api.post('/api/offers', body)).status, 400, JSON.stringify(body));
});

test('en euros : un produit de store exigé, et à une seule offre', async () => {
  const euro = await api.post('/api/offers', offerOf({ currency: 'eur', amount: 499 }));
  assert.equal((await api.post(`/api/offers/${euro.data._id}/status`, { status: 'active' })).status, 400);
  assert.equal((await api.put(`/api/offers/${euro.data._id}`, { ...offerOf({ currency: 'eur', amount: 499, products: { android: 'plan_7' } }), version: 1 })).status, 200);
  assert.equal((await api.post(`/api/offers/${euro.data._id}/status`, { status: 'active' })).status, 200);
  assert.equal((await api.post('/api/offers', offerOf({ currency: 'eur', amount: 499, products: { android: 'plan_7' } }))).status, 409);
  const copy = await api.post(`/api/offers/${euro.data._id}/duplicate`);
  assert.equal(copy.status, 201);
  assert.equal(copy.data.products.android, undefined);
});

test('une offre archivée ne revient pas', async () => {
  const offer = await api.post('/api/offers', offerOf());
  await api.post(`/api/offers/${offer.data._id}/status`, { status: 'archived' });
  assert.equal((await api.post(`/api/offers/${offer.data._id}/status`, { status: 'active' })).status, 409);
  assert.equal((await api.put(`/api/offers/${offer.data._id}`, { ...offerOf(), version: 2 })).status, 409);
});

test('des enregistrements simultanés gardent des révisions distinctes, la dernière complète', async () => {
  const before = (await api.get('/api/publication')).data.revision;
  const answers = await Promise.all(Array.from({ length: 6 }, (_, i) => api.post('/api/binders', { name: `Lot ${i}`, capacity: 10 + i, priceDiamonds: 5 })));
  assert.ok(answers.every((a) => a.status === 201));
  const { data } = await api.get('/api/publication');
  assert.equal(data.status, 'sent');
  assert.ok(data.revision > before);
  const state = await stack.backoffice.kibotos.client.economyState();
  assert.equal(state.revision, data.revision);
  assert.equal(state.hash, data.history[0].hash);
});

test('AdMob : identifiants contrôlés, rien d\'actif sans eux', async () => {
  const { data } = await api.get('/api/ads');
  assert.equal(data.value.enabled, false);
  assert.equal((await api.put('/api/ads', { version: 0, value: { ...data.value, enabled: true, testMode: false } })).status, 400);
  assert.equal((await api.put('/api/ads', { version: 0, value: { ...data.value, android: { ...data.value.android, appId: 'n-importe-quoi' } } })).status, 400);
  const good = { ...data.value, enabled: true, testMode: false, android: { ...data.value.android, appId: 'ca-app-pub-1234567890123456~1234567890' } };
  assert.equal((await api.put('/api/ads', { version: 0, value: good })).status, 200);
});
