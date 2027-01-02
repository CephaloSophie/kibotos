import { copyFile, readdir, rename, rm, stat, truncate, utimes, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { col, PNG, startServer } from './helpers.js';
import { getDb, siblingDb } from '../src/core/database/connection.js';
import { backupDir } from '../src/modules/backup/services/backupFiles.js';
import { dailyBackup, dailyBackupState, dailyDir } from '../src/modules/backup/services/dailyBackup.js';
import { verifyBackup } from '../src/modules/backup/services/verifyBackup.js';
import { restoreDatabase } from '../src/modules/backup/services/restoreDatabase.js';
import { storageUsed } from '../src/modules/media/services/storageQuota.js';

/*
 * La copie du jour, et le plafond de disque : ce qui protège le serveur quand
 * personne ne regarde. Une copie se juge en la rechargeant.
 */

let app;
let alice;
let neuve;
const DAY = 86_400_000;

before(async () => {
  app = await startServer();
  alice = await app.makeUser('alice');
  neuve = siblingDb(`${getDb().databaseName}_neuve`);
  await alice.client.post('/api/favorites', { name: 'Mes « belles » : {"a":[1]}\n]}' });
});
after(async () => {
  await neuve.dropDatabase();
  await rm(backupDir(), { recursive: true, force: true });
  delete process.env.KIBOTOS_MAX_STORAGE_MB;
  await app.stop();
});

const contenu = async (db) => {
  const out = {};
  for (const { name } of await db.listCollections({}, { nameOnly: true }).toArray()) {
    const documents = await db.collection(name).find().sort({ _id: 1 }).toArray();
    if (documents.length) out[name] = { documents, indexes: (await db.collection(name).indexes()).map((i) => i.name).sort() };
  }
  return out;
};

describe('la sauvegarde du jour', () => {
  let file;

  it('se fait une fois par jour, et pas du tout sans réglage', async () => {
    assert.equal(await dailyBackup({ keepDays: 0 }), null);
    ({ file } = await dailyBackup({ keepDays: 30 }));
    assert.equal(await dailyBackup({ keepDays: 30 }), null, 'celle d\'aujourd\'hui est faite');
    assert.equal(((await stat(file)).mode & 0o077), 0, 'lisible de son seul propriétaire');
  });

  it('dit quand elle manque depuis deux jours', async () => {
    assert.equal(await dailyBackupState({ keepDays: 30 }), 'ok');
    assert.equal(await dailyBackupState({ keepDays: 30, now: Date.now() + 3 * DAY }), 'late');
    assert.equal((await app.client().get('/api/health')).data.backup, 'off', 'cet environnement n\'en fait pas');
  });

  it('se recharge à l\'identique dans une base neuve, index compris', async () => {
    const counts = await restoreDatabase(file, neuve);
    assert.equal(counts.users, 1);
    assert.deepEqual(await contenu(neuve), await contenu(getDb()));
  });

  it('se vérifie en la rechargeant à part, sans rien laisser derrière', async () => {
    const before = await contenu(getDb());
    const { counts, faults } = await verifyBackup(file);
    assert.deepEqual([counts.users, faults], [1, []]);
    assert.deepEqual(await contenu(getDb()), before);
    assert.deepEqual(await siblingDb(`kibotos_essai_copie_${process.pid}`).listCollections().toArray(), []);
  });

  it('ne se recharge jamais par-dessus des données', async () => {
    await assert.rejects(restoreDatabase(file, neuve), /contient déjà des données/);
  });

  it('refuse un fichier coupé', async () => {
    const coupe = path.join(dailyDir(), 'coupe.ejson.gz');
    await copyFile(file, coupe);
    await truncate(coupe, Math.floor((await stat(coupe)).size / 2));
    await neuve.dropDatabase();
    await assert.rejects(restoreDatabase(coupe, neuve));
    await assert.rejects(verifyBackup(coupe));
    await rm(coupe);
  });

  it('efface les siennes passées 30 jours, jamais une copie faite à la main', async () => {
    const vieux = new Date(Date.now() - 31 * DAY);
    const ancienne = file.replace(/\d{4}(-\d{2}){5}/, '2026-01-01-00-00-00');
    const main = path.join(dailyDir(), 'copie-a-garder.ejson.gz');
    await rename(file, ancienne);
    await writeFile(main, '');
    for (const f of [ancienne, main]) await utimes(f, vieux, vieux);
    const suivante = await dailyBackup({ keepDays: 30, now: Date.now() + 1000 });
    assert.equal(suivante.removed, 1);
    assert.deepEqual((await readdir(dailyDir())).sort(), ['copie-a-garder.ejson.gz', path.basename(suivante.file)].sort());
  });
});

describe('le plafond de disque d\'un compte', () => {
  const importe = (code, octets) => alice.client.post('/api/series/import', {
    series: { name: `Série ${code}`, code, setNumber: code }, categoryId: String(app.category._id),
    // Un PNG valide, suivi de remplissage : le poids compte, pas l'image.
    cards: [{ number: '001/001', name: 'Lourde', imageBase64: Buffer.concat([Buffer.from(PNG.split(',').at(-1), 'base64'), Buffer.alloc(octets)]).toString('base64') }],
  });

  it('refuse avant d\'écrire, et laisse le reste intact', async () => {
    process.env.KIBOTOS_MAX_STORAGE_MB = '1';
    assert.equal((await importe('UNE', 700_000)).status, 201);
    const avant = await storageUsed(alice.user._id);
    assert.ok(avant > 700_000);

    const refus = await importe('DEUX', 700_000);
    assert.equal(refus.status, 413);
    assert.match(refus.data.error, /occupent 1 Mo sur 1/);
    assert.equal(await storageUsed(alice.user._id), avant);
    assert.equal(await col.series().countDocuments({ ownerId: alice.user._id }), 1);

    const { _id } = await col.series().findOne({ ownerId: alice.user._id });
    const carte = await alice.client.post(`/api/series/${_id}/cards`, { name: 'De trop', imageBase64: Buffer.concat([Buffer.from(PNG.split(',').at(-1), 'base64'), Buffer.alloc(700_000)]).toString('base64') });
    assert.equal(carte.status, 413);
    assert.equal((await alice.client.post(`/api/series/${_id}/cards`, { name: 'Sans visuel' })).status, 201);
  });

  it('se libère en supprimant une série', async () => {
    const { _id } = await col.series().findOne({ ownerId: alice.user._id });
    assert.equal((await alice.client.del(`/api/series/${_id}`)).status, 200);
    assert.equal(await storageUsed(alice.user._id), 0);
    assert.equal((await importe('TROIS', 700_000)).status, 201);
  });
});
