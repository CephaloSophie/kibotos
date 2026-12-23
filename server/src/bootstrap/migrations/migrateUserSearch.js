import { bulkWrite } from '../../core/database/bulkWrite.js';
import { col } from '../../core/database/collections.js';
import { normalize } from '../../core/text.js';

/** Nom cherchable (`searchName`) des comptes d'avant : une fois, reconnaissable à son absence. */
export async function migrateUserSearch() {
  const rows = await col.users().find({ searchName: { $exists: false } }, { projection: { username: 1, displayName: 1 } }).toArray();
  await bulkWrite(col.users(), rows.map((u) => ({
    updateOne: { filter: { _id: u._id }, update: { $set: { searchName: normalize(u.displayName ?? u.username) } } },
  })));
  return { users: rows.length };
}
