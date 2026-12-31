import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { StaffRole } from '../src/core/access/StaffRole.js';
import { startStack, type Stack } from './support/startStack.js';

let stack: Stack;
before(async () => { stack = await startStack(); });
after(async () => { await stack.stop(); });

const cards = Array.from({ length: 3 }, (_, i) => ({ number: String(i + 1), name: `Carte ${i + 1}`, priceEur: 1 }));

test('une série : saisie, envoyée au bon validateur, publiée, lue par un joueur', async () => {
  const { api: editor } = await stack.member('eli', StaffRole.Editor);
  const { api: admin, staff: adminStaff } = await stack.member('ana', StaffRole.Admin);
  const { staff: peer } = await stack.member('eva', StaffRole.Editor);

  const created = await editor.post('/api/catalog/series', { name: 'Essai', code: 'ESS', setNumber: '3', categoryId: String(stack.kibotos.category._id) });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  const id = created.data._id as string;
  for (const card of cards) {
    const added = await editor.post(`/api/catalog/series/${id}/cards`, card);
    assert.equal(added.status, 201, JSON.stringify(added.data));
  }

  const eligible = (await editor.get('/api/catalog/reviewers?type=series')).data.data as { _id: string }[];
  assert.ok(eligible.some((s) => s._id === adminStaff._id));
  assert.ok(!eligible.some((s) => s._id === peer._id));
  assert.equal((await editor.post(`/api/catalog/series/${id}/submit`, { reviewerId: peer._id })).status, 400);
  assert.equal((await editor.post(`/api/catalog/series/${id}/publish`)).status, 403);
  assert.equal((await editor.post(`/api/catalog/series/${id}/submit`, { reviewerId: adminStaff._id, message: 'Prête' })).status, 201);

  const box = (await admin.get('/api/catalog/reviews?box=assigned&status=pending')).data;
  assert.equal(box.data.length, 1);
  assert.equal((await admin.post(`/api/catalog/reviews/${box.data[0]._id}/approve`, { comment: 'Bien' })).status, 200);
  const player = (await stack.kibotos.makeUser('lectrice')).client;
  assert.equal((await player.get(`/api/series/${id}`)).status, 200);

  const journal = (await admin.get('/api/audit/kibotos')).data.data as { actor: { username: string } }[];
  assert.ok(journal.some((l) => l.actor.username === 'eli'));
});

test('les objectifs d\'une série : quelles cartes, quels tirages, combien', async () => {
  const { api } = await stack.member('buts');
  const made = await api.post('/api/catalog/series/import', {
    series: { name: 'Objectifs', code: 'OBJ', setNumber: 'OBJ' },
    cards: cards.map((card, i) => ({ ...card, versions: i ? ['Standard'] : ['Standard', 'Reverse'] })),
    categoryId: String(stack.kibotos.category._id),
  });
  const url = `/api/catalog/series/${made.data.seriesId}`;
  const goals = [{ key: 'principal', cards: '1-2', versions: null, note: null }, { key: 'master', cards: '*', versions: ['Standard', 'Reverse'], note: 'Avec les reverses' }];
  assert.equal((await api.patch(url, { goals })).status, 200);
  const read = (await api.get(`${url}/goals`)).data;
  assert.deepEqual([read.goals, read.counts.master, read.cards.length], [goals, { cards: 3, total: 4 }, 3]);
  assert.equal((await api.patch(url, { goals: [{ key: 'master', cards: '9' }] })).status, 400, 'aucune carte à cette position');
});

test('un import passe en flux, et une route non prévue ne passe pas', async () => {
  const { api } = await stack.member('chef');
  const done = await api.post('/api/catalog/series/import', {
    series: { name: 'Importée', code: 'IMP', setNumber: '3' }, cards, categoryId: String(stack.kibotos.category._id),
  });
  assert.ok(done.status === 200 || done.status === 201, JSON.stringify(done.data));
  assert.equal(done.data.cardsImported, cards.length);
  assert.equal((await api.get(`/api/catalog/series/${done.data.seriesId}`)).data.counts.cards, cards.length);
  assert.equal((await api.post('/api/catalog/series/import', { rien: true })).status, 400);
  assert.equal((await api.get('/api/catalog/economy')).status, 404);
  assert.equal((await api.get('/api/catalog/series/pas-un-id')).status, 404);
});

test('joueurs : créer, donner une seule fois, désactiver', async () => {
  const { api } = await stack.member('gestion');
  await api.put('/api/rewards', { version: 0, value: { enabled: false, days: [1], vipMultiplier: 1 } });
  const made = await api.post('/api/players', { username: 'nouveau', password: 'motdepasse-solide' });
  assert.equal(made.status, 201, JSON.stringify(made.data));
  const url = `/api/players/${made.data._id}`;
  const gift = { opId: 'don-00000001', diamonds: 50, vipDays: 3, scans: 5, reason: 'Bienvenue' };
  assert.equal((await api.post(`${url}/grants`, gift)).status, 201);
  assert.equal((await api.post(`${url}/grants`, gift)).data.replayed, true);
  const { data } = await api.get(url);
  assert.equal(data.wallet.diamonds, 50);
  assert.equal((await api.get(`${url}/operations`)).data.data.length, 1);
  assert.equal((await api.patch(url, { status: 'disabled' })).status, 200);
  assert.equal((await api.get('/api/players?q=nouv')).data.data[0].status, 'disabled');
});
