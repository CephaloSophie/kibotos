import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { col } from '../../../core/database/collections.js';
import { exportCollection } from '../../collection/services/buildCollectionExport.js';
import { backupEconomy } from './backupEconomy.js';
import { backupDir, keepLatest, listBackups, stampNow } from './backupFiles.js';

/** Sauvegarde la collection d'un compte ; null si elle est vide. */
async function backupUser(user, reason) {
  const data = await exportCollection(user);
  if (!data.cards.length) return null;
  await mkdir(backupDir(), { recursive: true });
  const file = path.join(backupDir(), `collection-${user.username}-${stampNow()}.json`);
  await writeFile(file, JSON.stringify({ ...data, reason }, null, 2));

  const mine = (await listBackups()).filter((b) => b.username === user.username);
  await keepLatest(mine.map((b) => b.file));
  return { file, cards: data.cards.length, copies: data.counts.copies };
}

/** Une sauvegarde par compte qui possède des cartes, et une des portefeuilles. */
export async function backupNow({ reason = 'manuelle', maxUsers = Infinity } = {}) {
  const owners = await col.items().distinct('userId', { userId: { $exists: true } });
  // Les portefeuilles tiennent en un fichier : ils se sauvegardent quel que soit le nombre de comptes.
  const economy = await backupEconomy();
  if (owners.length > maxUsers) return { skipped: owners.length };
  const users = await col.users().find({ _id: { $in: owners } }, { projection: { username: 1, displayName: 1 } }).toArray();

  const result = { users: 0, cards: 0, copies: 0, files: [] };
  for (const user of users) {
    const saved = await backupUser(user, reason);
    if (!saved) continue;
    result.users += 1;
    result.cards += saved.cards;
    result.copies += saved.copies;
    result.files.push(saved.file);
  }
  if (economy) result.files.push(economy);
  return result.files.length ? result : null;
}
