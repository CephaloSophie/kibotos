import assert from 'node:assert/strict';
import { generateKeyPairSync, randomBytes, verify } from 'node:crypto';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { SecretVault } from '../src/core/security/SecretVault.js';
import { signJwt } from '../src/modules/payments/services/signJwt.js';
import { startStack, type Stack } from './support/startStack.js';

let stack: Stack;
before(async () => { stack = await startStack(); });
after(async () => { await stack.stop(); });

const ec = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const p8 = ec.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();

test('le coffre lie un secret à sa place et à sa clé maître', () => {
  const vault = new SecretVault(randomBytes(32).toString('base64'));
  const sealed = vault.seal('secret', 'a:cle');
  assert.equal(vault.open(sealed, 'a:cle'), 'secret');
  assert.notEqual(sealed, vault.seal('secret', 'a:cle'), 'un vecteur neuf à chaque fois');
  assert.throws(() => vault.open(sealed, 'b:cle'));
  assert.throws(() => new SecretVault(randomBytes(32).toString('base64')).open(sealed, 'a:cle'));
  assert.throws(() => new SecretVault('trop-court'));
  assert.throws(() => new SecretVault('').seal('x', 'y'));
});

test('un jeton Apple se vérifie avec la clé publique', () => {
  const [head, body, signature] = signJwt('ES256', p8, { iss: 'x' }).split('.');
  assert.ok(verify('sha256', Buffer.from(`${head}.${body}`), { key: ec.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature ?? '', 'base64url')));
});

test('une clé de store entre, ne ressort jamais et n\'est jamais publiée', async () => {
  const { api } = await stack.member('chef');
  const apple = { version: 0, enabled: true, environment: 'sandbox', appIdentifier: 'com.cephalosophie.kibotos', issuer: 'emetteur', keyId: 'ABC123' };
  assert.equal((await api.put('/api/payments/app-store', apple)).status, 400, 'activer sans clé');
  assert.equal((await api.put('/api/payments/app-store', { ...apple, privateKey: 'pas une clé' })).status, 400);
  assert.equal((await api.put('/api/payments/app-store', { ...apple, privateKey: rsa })).status, 400, 'mauvais type de clé');
  const saved = await api.put('/api/payments/app-store', { ...apple, privateKey: p8 });
  assert.equal(saved.status, 200);
  assert.equal(saved.data.hasKey, true);

  const google = await api.put('/api/payments/google-play', {
    version: 0, enabled: true, environment: 'production', appIdentifier: 'com.cephalosophie.kibotos',
    privateKey: JSON.stringify({ type: 'service_account', client_email: 'robot@projet.iam', private_key: rsa }),
  });
  assert.equal(google.status, 200);
  assert.equal(google.data.issuer, 'robot@projet.iam');

  const list = await api.get('/api/payments');
  await api.post('/api/publication/send');
  const stored = await Promise.all(['storeAccounts', 'auditLogs', 'publications'].map((c) => mongoose.connection.db!.collection(c).find().toArray()));
  const inner = p8.split('\n')[1]!;
  for (const text of [JSON.stringify(list.data), JSON.stringify(saved.data), JSON.stringify(stored)]) {
    assert.ok(!text.includes(inner));
    assert.ok(!text.includes('PRIVATE KEY'));
  }
  assert.ok(!JSON.stringify(stored[2]).includes('app-store'));

  const renamed = await api.put('/api/payments/app-store', { ...apple, version: 1, keyId: 'XYZ789' });
  assert.equal(renamed.data.hasKey, true, 'la clé reste quand elle n\'est pas renvoyée');
  assert.equal((await api.put('/api/payments/app-store', { ...apple, version: 1 })).status, 409);
});
