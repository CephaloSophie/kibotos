import { existsSync } from 'node:fs';
import { readdir, stat, unlink } from 'node:fs/promises';
import path from 'node:path';
import { config } from '../../../core/config/config.js';
import { ROOT } from '../../../core/config/environment.js';

/**
 * Où vivent les sauvegardes, et combien on en garde.
 *
 * Toute autre base que la vraie (`pokedex`) range les siennes dans
 * `backups/<base>/` : un compte du même nom sur la base de test ne doit ni
 * se confondre avec le vrai, ni faire sortir ses sauvegardes de la rotation.
 */
const REAL_DB = 'pokedex';
const KEEP = 40;

export const backupDir = () => (config.mongoDb() === REAL_DB ? path.join(ROOT, 'backups') : path.join(ROOT, 'backups', config.mongoDb()));
export const rawDir = () => path.join(ROOT, 'backups', 'raw');
export const stampNow = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

/** Efface les plus anciennes d'une liste triée par nom, donc par date. */
export async function keepLatest(files) {
  for (const file of files.slice(0, Math.max(0, files.length - KEEP))) await unlink(file);
}

/** Les sauvegardes de collection de la base courante, de la plus ancienne à la plus récente. */
export async function listBackups() {
  const dir = backupDir();
  if (!existsSync(dir)) return [];
  const names = (await readdir(dir)).filter((f) => f.endsWith('.json')).sort();
  return Promise.all(names.map(async (name) => {
    const file = path.join(dir, name);
    const { size, mtime } = await stat(file);
    // collection-<identifiant>-AAAA-MM-JJ-… ; les anciennes n'ont pas d'identifiant.
    const m = name.match(/^collection-(?:([a-z0-9._-]+?)-)?(\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2})\.json$/);
    return { name, file, size, mtime, username: m?.[1] ?? null };
  }));
}
