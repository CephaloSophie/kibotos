import { col } from '../../../core/database/collections.js';
import { cardSnapshot } from '../../cards/domain/cardSnapshot.js';
import { addCopies } from '../../collection/services/copies.js';
import { removeForMovement } from '../../movements/services/removeForMovement.js';
import { canSeeCard } from '../../series/domain/visibility.js';

/** Sortie tracée : on saura d'où vient la différence, et on peut revenir dessus. */
async function declareLoss(userId, card, quantity, inventoryId) {
  const now = new Date();
  const { insertedId } = await col.movements().insertOne({
    userId,
    categoryId: card.categoryId ?? null,
    kind: 'loss',
    at: now,
    out: { cardId: card._id, seriesId: card.seriesId, setNumber: card.setNumber, quantity, card: cardSnapshot(card) },
    in: null,
    person: null,
    place: null,
    note: `Écart constaté au pointage du ${now.toLocaleDateString('fr-FR')}`,
    priceEur: null,
    cancelled: false,
    inventoryId,
    createdAt: now,
  });
  try {
    await removeForMovement(userId, insertedId, card._id, quantity);
    return true;
  } catch {
    return false;
  }
}

/**
 * Aligne la collection sur ce qui a été compté : un manque sort comme **perte**,
 * un surplus rentre comme exemplaire retrouvé.
 *
 * @returns la série touchée, ou null si la carte n'a pas pu être ajustée
 */
export async function settleGap(user, line, gap, inventoryId) {
  const card = await col.cards().findOne({ _id: line.cardId });
  if (!canSeeCard(card, user)) return null;
  if (gap > 0) await addCopies(user._id, card, gap, { note: 'Exemplaire retrouvé au pointage' });
  else if (!(await declareLoss(user._id, card, -gap, inventoryId))) return null;
  return card.seriesId;
}
