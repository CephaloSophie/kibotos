import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { StaffRole } from '../src/core/access/StaffRole.js';
import { PASSWORD, startStack, type Stack } from './support/startStack.js';

let stack: Stack;
before(async () => { stack = await startStack(); });
after(async () => { await stack.stop(); });

test('sans session, aucune route ne répond', async () => {
  const anonymous = stack.client();
  for (const url of ['/dashboard', '/staff', '/players', '/catalog/series', '/catalog/reviewers', '/offers', '/payments', '/publication', '/audit', '/kibotos/images/x.webp']) {
    assert.equal((await anonymous.get(`/api${url}`)).status, 401, url);
  }
  assert.equal((await anonymous.get('/api/health')).status, 200);
});

test('connexion : cookie HttpOnly strict, session relue, déconnexion', async () => {
  const { api } = await stack.member('ada');
  const login = await stack.client().post('/api/auth/login', { username: 'ada', password: PASSWORD });
  const cookie = login.headers.getSetCookie()[0] ?? '';
  assert.match(cookie, /^kibotos_bo_session=/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
  const me = await api.get('/api/auth/me');
  assert.equal(me.data.staff.username, 'ada');
  assert.equal(me.data.staff.passwordHash, undefined);
  await api.post('/api/auth/logout');
  assert.equal((await api.get('/api/auth/me')).status, 401);
});

test('les essais de connexion sont comptés', async () => {
  await stack.member('bob');
  const c = stack.client();
  for (let i = 0; i < 5; i += 1) assert.equal((await c.post('/api/auth/login', { username: 'bob', password: 'faux' })).status, 401);
  assert.equal((await c.post('/api/auth/login', { username: 'bob', password: PASSWORD })).status, 429);
});

test('une écriture venue d\'un autre site est refusée', async () => {
  const { api } = await stack.member('cleo');
  const res = await api.req('POST', '/api/auth/logout', {}, { origin: 'https://ailleurs.example' });
  assert.equal(res.status, 403);
});

test('chaque rôle s\'arrête à ses droits', async () => {
  const { api: editor } = await stack.member('eli', StaffRole.Editor);
  const { api: admin } = await stack.member('ana', StaffRole.Admin);
  for (const api of [editor, admin]) {
    for (const url of ['/staff', '/players', '/offers', '/payments', '/accounts', '/rewards', '/binders', '/ads', '/publication']) {
      assert.equal((await api.get(`/api${url}`)).status, 403, url);
    }
    assert.equal((await api.get('/api/catalog/series')).status, 200);
  }
  const board = await editor.get('/api/dashboard');
  assert.equal(board.status, 200);
  assert.equal(board.data.summary, null);
});

test('équipe : désactiver ferme les sessions, le dernier super administrateur reste', async () => {
  const { api, staff } = await stack.member('zoe');
  const { staff: other, api: otherApi } = await stack.member('yan', StaffRole.Admin);
  assert.equal((await api.patch(`/api/staff/${other._id}`, { status: 'disabled' })).status, 200);
  assert.equal((await otherApi.get('/api/auth/me')).status, 401);
  assert.equal((await api.patch(`/api/staff/${staff._id}`, { role: 'editor' })).status, 400);
  assert.equal((await api.post('/api/staff', { username: 'yan', password: PASSWORD, role: 'admin' })).status, 409);
  assert.equal((await api.post('/api/staff', { username: 'court', password: 'court', role: 'admin' })).status, 400);
  const journal = await api.get('/api/audit?type=staff');
  assert.ok(journal.data.data.some((l: { action: string }) => l.action === 'staff.update'));
  assert.doesNotMatch(JSON.stringify(journal.data), /scrypt/);
});
