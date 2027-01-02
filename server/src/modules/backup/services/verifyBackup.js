import { siblingDb } from '../../../core/database/connection.js';
import { checkIntegrity } from '../../integrity/services/checkIntegrity.js';
import { assertEmpty, restoreDatabase } from './restoreDatabase.js';

/**
 * Une copie ne vaut que si elle se recharge : on le fait, dans une base à elle,
 * vide avant et effacée après, puis on regarde si ce qu'elle contient se tient.
 */
export async function verifyBackup(file) {
  const db = siblingDb(`kibotos_essai_copie_${process.pid}`);
  // Vide avant tout : ce qu'on efface à la fin ne vient que d'ici.
  await assertEmpty(db);
  try {
    const counts = await restoreDatabase(file, db);
    return { counts, faults: (await checkIntegrity(db)).filter((result) => result.count) };
  } finally {
    await db.dropDatabase();
  }
}
