import { existsSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { col, PNG, startServer } from './helpers.js';
import { getDb } from '../src/core/database/connection.js';
import { backupDir, listBackups } from '../src/modules/backup/services/backupFiles.js';
import { backupNow } from '../src/modules/backup/services/backupNow.js';
import { finishDeletions } from '../src/modules/users/services/eraseAccount.js';

/*
 * Supprimer son compte (docs/juridique.md, sujet 6) : tout part, et rien de ce
 * qui appartient à un autre ne bouge. La recherche se fait dans la base entière,
 * pas dans une liste : une collection ajoutée demain et oubliée se verrait ici.
 */

let app;
let alice;
let bob;
let chef;
let cartes;

/** Les collections où l'identifiant (ou le nom) d'un compte apparaît encore. */
async function traces(...marques) {
  const found = [];
  for (const { name } of await getDb().listCollections({}, { nameOnly: true }).toArray()) {
    const lignes = (await getDb().collection(name).find().toArray()).map((doc) => JSON.stringify(doc));
    if (lignes.some((ligne) => marques.some((marque) => ligne.includes(marque)))) found.push(name);
  }
  return found.sort();
}

/** Un peu de tout ce qu'un collectionneur peut posséder. */
async function vit(who) {
  const c = who.client;
  assert.equal((await c.post('/api/collection/batches', { lines: cartes.map((cardId) => ({ cardId, quantity: 2 })) })).status, 201);
  await c.post('/api/favorites', { name: `Liste de ${who.user.username}` });
  assert.equal((await c.post('/api/movements', { kind: 'gift', outCardId: cartes[0], quantity: 1, person: 'Un ami' })).status, 201);
  await c.post('/api/inventory/sessions', { scope: 'all' });
  const privee = await c.post('/api/series/import', {
    series: { name: `Série de ${who.user.username}`, code: 'PRV', setNumber: 'PRV' }, categoryId: String(app.category._id),
    cards: [{ number: '001/001', name: 'À moi', priceEur: 1, imageBase64: PNG }],
  });
  assert.equal(privee.data.private, true, JSON.stringify(privee.data));
  assert.equal((await chef.staff.post(`/service/players/${who.user._id}/grants`, { diamonds: 50, reason: 'Test', opId: `don-${who.user.username}-0001` })).status < 300, true);
  await c.post('/api/economy/scans', { scanId: `scan-${who.user.username}-0001` });
  return path.join(process.env.KIBOTOS_STORAGE_DIR, String(who.user._id));
}

const supprime = (who, body) => who.client.req('DELETE', '/api/auth/me', body);

before(async () => {
  app = await startServer();
  [alice, bob] = [await app.makeUser('alice'), await app.makeUser('bob')];
  chef = await app.makeUser('chef', 'superadmin');
  const { data } = await chef.staff.post('/service/series/import', {
    series: { name: 'Commune', code: 'COM', setNumber: 'COM' }, categoryId: String(app.category._id), publish: true,
    cards: [1, 2].map((n) => ({ number: `00${n}/002`, name: `Carte ${n}`, priceEur: 1 })),
  });
  app.created.series.push(data.seriesId);
  cartes = (await col.cards().find().sort({ index: 1 }).toArray()).map((card) => String(card._id));
});
after(async () => {
  await rm(backupDir(), { recursive: true, force: true });
  await app.stop();
});

describe('supprimer son compte', () => {
  it('exige le mot de passe et l\'identifiant retapé, sans rien écrire sinon', async () => {
    await vit(alice);
    const avant = await col.items().countDocuments({ userId: alice.user._id });
    assert.equal((await supprime(alice, { username: 'alice', password: 'pas-le-bon-1' })).status, 400);
    const sansNom = await supprime(alice, { username: 'bob', password: alice.password });
    assert.deepEqual([sansNom.status, /retapez votre identifiant/.test(sansNom.data.error)], [400, true]);
    assert.equal((await app.client().req('DELETE', '/api/auth/me', { username: 'alice', password: alice.password })).status, 401);
    assert.equal(await col.items().countDocuments({ userId: alice.user._id }), avant);
    assert.equal((await alice.client.get('/api/auth/me')).status, 200);
  });

  it('efface tout ce qui est à elle, partout, et rien de Bob', async () => {
    const [dossierBob, dossierAlice] = [await vit(bob), path.join(process.env.KIBOTOS_STORAGE_DIR, String(alice.user._id))];
    await backupNow();
    assert.deepEqual((await listBackups()).map((b) => b.username).sort(), ['alice', 'bob']);
    const avantBob = await traces(String(bob.user._id));
    const telephone = app.client();
    await telephone.login('alice', alice.password, { client: 'mobile' });
    assert.ok(existsSync(dossierAlice));

    const res = await supprime(alice, { username: ' Alice ', password: alice.password });
    assert.deepEqual([res.status, res.data], [200, { deleted: true }]);

    assert.deepEqual(await traces(String(alice.user._id)), ['auditLogs'], 'le journal garde la date et l\'identifiant interne');
    assert.deepEqual(await traces('alice', 'Alice'), [], 'mais plus son nom, nulle part');
    assert.equal(existsSync(dossierAlice), false);
    assert.equal((await telephone.get('/api/v1/auth/me')).status, 401, 'ses autres appareils sont déconnectés');
    assert.equal((await app.client().post('/api/auth/login', { username: 'alice', password: alice.password })).status, 401);

    assert.deepEqual(await traces(String(bob.user._id)), avantBob);
    assert.ok(existsSync(dossierBob));
    assert.deepEqual((await listBackups()).map((b) => b.username), ['bob']);
    assert.equal(await col.cards().countDocuments({ ownerId: null }), 2, 'le catalogue ne bouge pas');
  });

  it('rend l\'identifiant libre : le suivant part d\'une collection vide', async () => {
    const autre = await app.makeUser('alice');
    assert.equal((await autre.client.get('/api/collection/export')).data.cards.length, 0);
  });

  it('reprend une suppression coupée par un arrêt', async () => {
    await col.users().updateOne({ _id: bob.user._id }, { $set: { status: 'deleting' } });
    await col.items().deleteMany({ userId: bob.user._id });
    assert.equal(await finishDeletions(), 1);
    assert.deepEqual(await traces(String(bob.user._id)), ['auditLogs']);
    assert.equal(await finishDeletions(), 0);
  });

  it('freine les essais de mot de passe d\'une session ouverte', async () => {
    const carol = await app.makeUser('carol');
    const codes = [];
    for (let i = 0; i < 11; i += 1) codes.push((await supprime(carol, { username: 'carol', password: `essai-${i}` })).status);
    assert.deepEqual([codes[9], codes[10]], [400, 429]);
  });
});
