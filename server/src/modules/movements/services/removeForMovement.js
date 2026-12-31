import { col } from '../../../core/database/collections.js';
import { exportedPrintings } from '../../collection/domain/printings.js';
import { removeCopies } from '../../collection/services/copies.js';

/**
 * Retire les exemplaires d'un mouvement déjà écrit, et y note les tirages
 * partis : une annulation rend la reverse, pas une carte ordinaire. Si la
 * collection ne suit pas, le mouvement disparaît et l'erreur remonte.
 *
 * @returns les tirages partis, ou undefined si aucun exemplaire n'en précisait
 */
export async function removeForMovement(userId, movementId, cardId, quantity) {
  let removed;
  try {
    ({ removed } = await removeCopies(userId, cardId, quantity));
  } catch (err) {
    await col.movements().deleteOne({ _id: movementId, userId });
    throw err;
  }
  const { versions } = exportedPrintings(removed);
  if (versions) await col.movements().updateOne({ _id: movementId, userId }, { $set: { 'out.versions': versions } });
  return versions;
}
