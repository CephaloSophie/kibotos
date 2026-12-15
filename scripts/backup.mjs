/**
 * Sauvegarde de la collection dans `backups/`.
 *
 *   npm run backup              → écrit une sauvegarde horodatée
 *   npm run backup -- --list    → liste les sauvegardes existantes
 *   npm run restore -- <fichier> [--replace]
 *
 * Le serveur appelle aussi `autoBackup()` à chaque démarrage : une sauvegarde
 * par tranche de 6 heures, les 40 dernières conservées.
 */
import { mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BACKUP_DIR = path.join(ROOT, 'backups');

const KEEP = 40;
const MIN_INTERVAL_MS = 6 * 3600 * 1000;

async function listBackups() {
  if (!existsSync(BACKUP_DIR)) return [];
  const names = (await readdir(BACKUP_DIR)).filter((f) => f.endsWith('.json')).sort();
  return Promise.all(names.map(async (name) => {
    const file = path.join(BACKUP_DIR, name);
    const { size, mtime } = await stat(file);
    return { name, file, size, mtime };
  }));
}

/** Écrit une sauvegarde ; retourne null si la collection est vide. */
export async function backupNow({ reason = 'manuelle' } = {}) {
  const { exportCollection } = await import('../server/src/collection-io.js');
  const data = await exportCollection();
  if (!data.cards.length) return null;

  await mkdir(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  const file = path.join(BACKUP_DIR, `collection-${stamp}.json`);
  await writeFile(file, JSON.stringify({ ...data, reason }, null, 2));

  const all = await listBackups();
  for (const old of all.slice(0, Math.max(0, all.length - KEEP))) await unlink(old.file);

  return { file, cards: data.cards.length, copies: data.counts.copies };
}

/** Sauvegarde au démarrage, sauf si une récente existe déjà. Ne jette jamais. */
export async function autoBackup() {
  try {
    const all = await listBackups();
    const last = all[all.length - 1];
    if (last && Date.now() - last.mtime.getTime() < MIN_INTERVAL_MS) return null;
    return await backupNow({ reason: 'automatique au démarrage' });
  } catch {
    return null;
  }
}

/** Recharge une sauvegarde. `replace` repart d'une collection vide. */
export async function restore(file, { replace = false } = {}) {
  const { importCollectionPayload } = await import('../server/src/collection-io.js');
  const payload = JSON.parse(await readFile(file, 'utf8'));
  return importCollectionPayload(payload, { mode: replace ? 'replace' : 'merge' });
}

/* ------------------------------------------------------------- ligne de commande */

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  process.loadEnvFile(path.join(ROOT, '.env'));
  const { connect, close } = await import('../server/src/db.js');
  await connect();

  try {
    if (args.includes('--list')) {
      const all = await listBackups();
      if (!all.length) console.log('Aucune sauvegarde dans backups/');
      for (const b of all) {
        console.log(`${b.name}  ${(b.size / 1024).toFixed(0)} Ko  ${b.mtime.toLocaleString('fr-FR')}`);
      }
    } else if (args[0] === '--restore') {
      const target = args[1];
      if (!target) throw new Error('Indiquez le fichier : npm run restore -- backups/collection-….json');
      const file = path.isAbsolute(target) ? target : path.join(ROOT, target);
      const res = await restore(file, { replace: args.includes('--replace') });
      console.log(`✔ ${res.added} carte(s), ${res.copies} exemplaire(s) rechargés`
        + (res.unknown.length ? ` — ${res.unknown.length} référence(s) inconnue(s)` : ''));
    } else {
      const res = await backupNow({ reason: 'manuelle' });
      if (!res) console.log('Collection vide : rien à sauvegarder.');
      else console.log(`✔ ${res.cards} carte(s), ${res.copies} exemplaire(s) → ${path.relative(ROOT, res.file)}`);
    }
  } finally {
    await close();
  }
}
