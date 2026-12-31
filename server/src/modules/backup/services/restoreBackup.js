import { readFile } from 'node:fs/promises';
import { col } from '../../../core/database/collections.js';
import { importCollectionPayload } from '../../collection/services/importCollectionPayload.js';

/** Recharge une sauvegarde sur un compte. `replace` repart d'une collection vide. */
export async function restoreBackup(file, { username, replace = false } = {}) {
  const payload = JSON.parse(await readFile(file, 'utf8'));
  const name = username ?? payload.owner?.username;
  if (!name) throw new Error('Précisez le compte : --user <identifiant>');
  const user = await col.users().findOne({ username: String(name).toLowerCase() });
  if (!user) throw new Error(`Compte « ${name} » introuvable`);
  return importCollectionPayload(payload, { user, mode: replace ? 'replace' : 'merge' });
}
