#!/usr/bin/env node
/**
 * Sauvegardes, dans `backups/`.
 *
 *   npm run backup                          → une sauvegarde par collectionneur
 *   npm run backup:full                     → toute la base (EJSON), dans backups/raw/
 *   npm run backup:daily                    → la même, dans la rotation de celles du jour
 *   npm run restore:full -- <fichier> --vers <base neuve>
 *   npm run backup:verify -- <fichier>      → la recharge dans une base d'essai, effacée après
 *   npm run backups                         → liste les sauvegardes
 *   npm run restore -- <fichier> --user <identifiant> [--replace]
 *
 * Une sauvegarde de collection porte le nom de son compte :
 * `collection-<identifiant>-<horodatage>.json`. Elle se recharge sur ce compte
 * ou sur un autre (`--user`), au format `pokedex-collection/1`.
 *
 * Diamants, VIP, scans et classeurs achetés (`wallets`, `walletOps`) partent à
 * part, tous comptes ensemble : `economie-<horodatage>.ejson`. Ils se rechargent
 * à la main, compte par compte, avec les types de MongoDB.
 *
 * Le serveur fait de même à chaque démarrage : une sauvegarde par tranche de
 * 6 heures, les 40 dernières gardées par compte ; et, chaque jour, une copie
 * complète gardée `KIBOTOS_BACKUP_DAYS` jours (`modules/backup`).
 */
import path from 'node:path';
import { loadEnvironment, ROOT } from '../server/src/core/config/environment.js';
import { readArgs } from './lib/args.mjs';

loadEnvironment();
const { config } = await import('../server/src/core/config/config.js');
const { close, connect, siblingDb } = await import('../server/src/core/database/connection.js');
const { backupDir, listBackups } = await import('../server/src/modules/backup/services/backupFiles.js');
const { backupNow } = await import('../server/src/modules/backup/services/backupNow.js');
const { rotatingBackup } = await import('../server/src/modules/backup/services/dailyBackup.js');
const { dumpDatabase } = await import('../server/src/modules/backup/services/dumpDatabase.js');
const { restoreBackup } = await import('../server/src/modules/backup/services/restoreBackup.js');
const { verifyBackup } = await import('../server/src/modules/backup/services/verifyBackup.js');
const { restoreDatabase } = await import('../server/src/modules/backup/services/restoreDatabase.js');

const { flag, option, positional } = readArgs();
const shown = (file) => path.relative(ROOT, file);

async function list() {
  const all = await listBackups();
  const where = shown(backupDir());
  console.log(all.length ? `Sauvegardes de la base « ${config.mongoDb()} », dans ${where}/ :` : `Aucune sauvegarde dans ${where}/`);
  for (const b of all) console.log(`${b.name}  ${(b.size / 1024).toFixed(0)} Ko  ${b.mtime.toLocaleString('fr-FR')}`);
}

async function restore() {
  const [target] = positional;
  if (!target) throw new Error('Indiquez le fichier : npm run restore -- backups/collection-….json --user <identifiant>');
  const res = await restoreBackup(path.resolve(ROOT, target), { username: option('--user'), replace: flag('--replace') });
  console.log(`✔ ${res.added} carte(s), ${res.copies} exemplaire(s) rechargés`
    + (res.unknown.length ? ` — ${res.unknown.length} référence(s) inconnue(s)` : ''));
}

const summary = (counts) => Object.entries(counts).map(([k, n]) => `${k} ${n}`).join(', ');

async function dump(write) {
  const res = await write();
  console.log(`✔ Base entière → ${shown(res.file)}\n  ${summary(res.counts)}`);
}

async function restoreFull() {
  const file = option('--restore-full');
  const target = option('--vers');
  if (!file || !target) throw new Error('Indiquez le fichier et une base neuve : npm run restore:full -- backups/raw/….ejson.gz --vers <base>');
  const counts = await restoreDatabase(path.resolve(ROOT, file), siblingDb(target));
  console.log(`✔ Copie rechargée dans « ${target} » : ${summary(counts)}`);
}

async function verify() {
  const [file] = positional;
  if (!file) throw new Error('Indiquez le fichier : npm run backup:verify -- backups/quotidiennes/….ejson.gz');
  const { counts, faults } = await verifyBackup(path.resolve(ROOT, file));
  console.log(`✔ ${path.basename(file)} se recharge : ${summary(counts)}`);
  for (const { label, count } of faults) console.log(`! ${label} : ${count}`);
}

async function backup() {
  const res = await backupNow({ reason: 'manuelle' });
  if (!res) return console.log('Aucune collection à sauvegarder.');
  console.log(`✔ ${res.users} compte(s), ${res.cards} carte(s), ${res.copies} exemplaire(s)`);
  for (const file of res.files) console.log(`  → ${shown(file)}`);
  return res;
}

try {
  // Une vérification écrit dans une base à elle : la courante reste telle quelle.
  await connect({ readOnly: flag('--verify') });
  if (flag('--list')) await list();
  else if (flag('--restore')) await restore();
  else if (flag('--restore-full')) await restoreFull();
  else if (flag('--verify')) await verify();
  else if (flag('--daily')) await dump(rotatingBackup);
  else if (flag('--full')) await dump(dumpDatabase);
  else await backup();
} catch (err) {
  console.error(`✖ ${err.message}`);
  process.exitCode = 1;
} finally {
  await close();
}
