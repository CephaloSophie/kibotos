import { existsSync } from 'node:fs';
import { readdir, stat, unlink } from 'node:fs/promises';
import path from 'node:path';
import { config } from '../../../core/config/config.js';
import { backupDir } from './backupFiles.js';
import { dumpDatabase } from './dumpDatabase.js';

const DAY_MS = 86_400_000;
const LABEL = 'jour';

export const dailyDir = () => path.join(backupDir(), 'quotidiennes');

/** Les siennes seulement : une copie faite à la main ne s'efface jamais toute seule. */
async function dailyFiles() {
  const dir = dailyDir();
  if (!existsSync(dir)) return [];
  const mine = new RegExp(`-${LABEL}-\\d{4}(-\\d{2}){5}\\.ejson\\.gz(\\.partiel)?$`);
  const names = (await readdir(dir)).filter((name) => mine.test(name));
  return Promise.all(names.map(async (name) => ({ file: path.join(dir, name), at: (await stat(path.join(dir, name))).mtimeMs })));
}

/** Une copie complète de la base ; les précédentes partent une fois passées leurs `keepDays` jours. */
export async function rotatingBackup({ keepDays = config.backupDays() || 30, now = Date.now() } = {}) {
  const saved = await dumpDatabase({ dir: dailyDir(), label: LABEL });
  // Après l'écriture : une sauvegarde manquée n'en efface aucune.
  const old = (await dailyFiles()).filter(({ file, at }) => file !== saved.file && now - at > keepDays * DAY_MS);
  for (const { file } of old) await unlink(file);
  return { ...saved, removed: old.length };
}

const lastDaily = async () => Math.max(0, ...(await dailyFiles()).filter(({ file }) => file.endsWith('.gz')).map(({ at }) => at));

/** `ok`, `late` après deux jours sans copie, `off` quand l'environnement n'en fait pas : ce que /api/health en dit. */
export async function dailyBackupState({ keepDays = config.backupDays(), now = Date.now() } = {}) {
  if (!keepDays) return 'off';
  return now - await lastDaily() > 2 * DAY_MS ? 'late' : 'ok';
}

/** La sauvegarde du jour, si la dernière a plus de 24 heures. `KIBOTOS_BACKUP_DAYS=0` : aucune. */
export async function dailyBackup({ keepDays = config.backupDays(), now = Date.now() } = {}) {
  if (!keepDays) return null;
  return now - await lastDaily() < DAY_MS ? null : rotatingBackup({ keepDays, now });
}
