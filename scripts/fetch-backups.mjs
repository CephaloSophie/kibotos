#!/usr/bin/env node
/**
 * Rapporte ici les copies quotidiennes du serveur : elles y vivent sur le même
 * disque que la base, et partiraient avec lui.
 *
 *   npm run backup:fetch                       du serveur vers backups/serveur/
 *   npm run backup:fetch -- --depuis <dossier> d'un disque monté ici
 *
 * Ne fait que lire sur le serveur. Une copie de plus de 30 jours s'efface ici
 * aussi : c'est la durée que promet la page « Supprimer mon compte ». La plus
 * récente est ensuite rechargée dans une base d'essai (npm run backup:verify).
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from '../server/src/core/config/environment.js';
import { readArgs } from './lib/args.mjs';
import { abort, log, ok } from './lib/console.mjs';
import { SERVER } from './lib/server.mjs';

const DAY_MS = 86_400_000;
const KEEP_DAYS = 30;
/** Les copies quotidiennes, et rien d'autre : ni une copie faite à la main, ni un fichier en cours d'écriture. */
const DAILY = /-jour-\d{4}(-\d{2}){5}\.ejson\.gz$/;

const from = readArgs().option('--depuis') ?? `${SERVER.host}:${SERVER.folder}/backups/kibotos/quotidiennes`;
const into = path.join(ROOT, 'backups', 'serveur');
mkdirSync(into, { recursive: true, mode: 0o700 });

log(`${from} → backups/serveur/`);
const { status } = spawnSync('rsync', [
  '-rtz', '--chmod=F600', '--include=*-jour-*.ejson.gz', '--exclude=*', '-e', 'ssh -o BatchMode=yes', `${from.replace(/\/$/, '')}/`, `${into}/`,
], { stdio: 'inherit' });
if (status !== 0) abort(`La copie a échoué (rsync, code ${status ?? 'inconnu'}). Rien n'a été effacé ici.`);

const copies = readdirSync(into).filter((name) => DAILY.test(name))
  .map((name) => ({ file: path.join(into, name), at: statSync(path.join(into, name)).mtimeMs }))
  .sort((a, b) => b.at - a.at);
const [latest] = copies;
if (!latest) abort('Aucune copie quotidienne là-bas.');

const expired = copies.filter(({ at }) => Date.now() - at > KEEP_DAYS * DAY_MS);
for (const { file } of expired) unlinkSync(file);
ok(`${copies.length - expired.length} copie(s) ici${expired.length ? `, ${expired.length} de plus de ${KEEP_DAYS} jours effacée(s)` : ''}`);

const age = Date.now() - latest.at;
if (age > 2 * DAY_MS) abort(`La plus récente a ${Math.floor(age / DAY_MS)} jours : le serveur ne sauvegarde plus (pm2 logs kibotos, « sauvegarde du jour »).`);
process.exitCode = spawnSync(process.execPath, [path.join(ROOT, 'scripts/backup.mjs'), '--verify', latest.file], { stdio: 'inherit' }).status ?? 1;
