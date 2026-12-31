import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { addCopies, giveBack, removeCopies } from '../../collection/services/copies.js';
import { canSeeCard } from '../../series/domain/visibility.js';
import { refreshUserSeriesStatsMany } from '../../series/services/userStats.js';

/** Annule un mouvement : la carte cédée revient, la carte reçue repart. */
export async function cancelMovement({ user, params }) {
  const userId = user._id;
  const _id = oid(params.id, 'mouvement');
  const movement = await col.movements().findOne({ _id, userId });
  if (!movement) throw new HttpError(404, 'Mouvement introuvable');
  if (movement.cancelled) throw new HttpError(400, 'Mouvement déjà annulé');

  // Avant de rien retirer : la carte cédée peut-elle revenir ?
  const outCard = await col.cards().findOne({ _id: movement.out.cardId });
  if (!canSeeCard(outCard, user)) throw new HttpError(400, 'La carte cédée n\'existe plus au catalogue');

  if (movement.in) {
    try {
      await removeCopies(userId, movement.in.cardId, movement.in.quantity, { movementId: _id });
    } catch {
      throw new HttpError(400, 'La carte reçue n\'est plus en collection : annulation impossible sans la remettre');
    }
  }
  const { quantity, copies, lost, versions } = movement.out;
  // Avant la 2.8.0, un mouvement ne gardait pas les exemplaires : ils reviennent à sa date.
  if (copies) await giveBack(userId, outCard, copies, lost);
  else await addCopies(userId, outCard, quantity, { acquiredAt: movement.at, movementId: _id, versions });

  await col.movements().updateOne({ _id, userId }, { $set: { cancelled: true, cancelledAt: new Date() } });
  await refreshUserSeriesStatsMany(userId, [movement.out.seriesId, movement.in?.seriesId].filter(Boolean));

  return { cancelled: true };
}
