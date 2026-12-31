import { rm } from 'node:fs/promises';
import path from 'node:path';
import { invalidateStats } from '../../../core/cache/statsCache.js';
import { col } from '../../../core/database/collections.js';
import { audit } from '../../audit/services/audit.js';
import { removeUserBackups } from '../../backup/services/removeUserBackups.js';
import { STORAGE_DIR } from '../../media/services/imageStorage.js';

/** Tout ce qui porte `userId`. Un oubli ici laisserait des données sans propriétaire : le test compare à la base. */
const OWNED = [
  'items', 'batches', 'favorites', 'movements', 'inventories', 'userSeries', 'wallets', 'walletOps', 'scanDays', 'sessions',
];

const SOMEONE = { _id: null, username: 'supprime', displayName: 'Compte supprimé', role: 'user' };

/** Le journal garde qu'une chose a eu lieu, plus à qui. Ce qui touche ses séries privées part avec elles. */
async function forgetInAudit(userId, seriesIds) {
  await col.auditLogs().deleteMany({ 'target.seriesId': { $in: seriesIds } });
  await col.auditLogs().updateMany({ 'actor._id': userId }, { $set: { actor: SOMEONE } });
  await col.auditLogs().updateMany(
    { 'target.type': 'user', 'target.id': userId },
    { $set: { 'target.label': SOMEONE.displayName, changes: [], comment: null, meta: null } },
  );
}

/**
 * Efface un compte et tout ce qu'il possède, sans retour.
 *
 * Sans transactions, l'ordre compte : le compte part en dernier. Coupé en
 * route, il reste marqué `deleting`, et la tâche de fond reprend — chaque étape
 * peut repasser sans dommage.
 */
export async function eraseAccount(user) {
  const userId = user._id;
  const seriesIds = (await col.series().find({ ownerId: userId }, { projection: { _id: 1 } }).toArray()).map((s) => s._id);

  for (const name of OWNED) await col[name]().deleteMany({ userId });
  await forgetInAudit(userId, seriesIds);
  await col.cards().deleteMany({ ownerId: userId });
  await col.series().deleteMany({ ownerId: userId });
  await rm(path.join(STORAGE_DIR, String(userId)), { recursive: true, force: true });
  await removeUserBackups(user.username);

  const { deletedCount } = await col.users().deleteOne({ _id: userId });
  if (deletedCount) await audit(SOMEONE, 'user.delete', { type: 'user', id: userId, label: SOMEONE.displayName });
  invalidateStats(userId);
}

/** Reprend les suppressions qu'un arrêt a coupées. */
export async function finishDeletions() {
  const users = await col.users().find({ status: 'deleting' }, { projection: { username: 1 } }).toArray();
  for (const user of users) await eraseAccount(user);
  return users.length;
}
