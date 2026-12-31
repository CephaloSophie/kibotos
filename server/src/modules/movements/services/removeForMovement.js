import { col } from '../../../core/database/collections.js';
import { exportedPrintings } from '../../collection/domain/printings.js';
import { removeCopies } from '../../collection/services/copies.js';

/**
 * Retire les exemplaires d'un mouvement déjà écrit, et les y garde tels quels
 * (`out.copies`, `out.lost`) : une annulation rend les mêmes, à leur date. Si la
 * collection ne suit pas, le mouvement disparaît et l'erreur remonte.
 * `version` : le tirage cédé, s'il est dit.
 *
 * @returns les tirages partis, ou undefined si aucun exemplaire n'en précisait
 */
export async function removeForMovement(userId, movementId, cardId, quantity, version = null) {
  let gone;
  try {
    gone = await removeCopies(userId, cardId, quantity, { version });
  } catch (err) {
    await col.movements().deleteOne({ _id: movementId, userId });
    throw err;
  }
  const { removed, lost } = gone;
  const { versions } = exportedPrintings(removed);
  await col.movements().updateOne({ _id: movementId, userId }, {
    $set: { 'out.copies': removed, 'out.lost': lost, ...(versions ? { 'out.versions': versions } : {}) },
  });
  return versions;
}
