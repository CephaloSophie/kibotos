import { config } from '../../../core/config/config.js';
import { listBackups } from './backupFiles.js';
import { backupNow } from './backupNow.js';

const MIN_INTERVAL_MS = 6 * 3600 * 1000;

/** Sauvegarde au démarrage, sauf si une récente existe déjà ; au-delà de quelques comptes, celle du jour la remplace. */
export async function autoBackup() {
  const last = (await listBackups()).sort((a, b) => a.mtime - b.mtime).at(-1);
  if (last && Date.now() - last.mtime.getTime() < MIN_INTERVAL_MS) return null;
  const saved = await backupNow({ reason: 'automatique au démarrage', maxUsers: config.autoBackupMaxUsers() });
  if (saved?.skipped) {
    console.warn(`⚠ ${saved.skipped} collections : pas de sauvegarde par compte au démarrage. La copie complète du jour les garde toutes (KIBOTOS_BACKUP_DAYS).`);
    return null;
  }
  return saved;
}
