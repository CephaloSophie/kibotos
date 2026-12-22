import { col } from './db.js';
import { normalize } from './lib.js';

/** Nom cherchable (`searchName`) des comptes d'avant : une fois, reconnaissable à son absence. */
export async function migrateUserSearch() {
  const rows = await col.users().find({ searchName: { $exists: false } }, { projection: { username: 1, displayName: 1 } }).toArray();
  for (let i = 0; i < rows.length; i += 500) {
    await col.users().bulkWrite(rows.slice(i, i + 500).map((u) => ({
      updateOne: { filter: { _id: u._id }, update: { $set: { searchName: normalize(u.displayName ?? u.username) } } },
    })), { ordered: false });
  }
  return { users: rows.length };
}
