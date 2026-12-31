import { unlink } from 'node:fs/promises';
import { listBackups } from './backupFiles.js';

/** Efface les sauvegardes d'un compte supprimé : la rotation, elle, ne passe plus pour lui. */
export async function removeUserBackups(username) {
  const mine = (await listBackups()).filter((backup) => backup.username === username);
  for (const { file } of mine) await unlink(file);
  return mine.length;
}
