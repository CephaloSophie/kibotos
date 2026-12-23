import { bulkWrite } from '../../../core/database/bulkWrite.js';
import { col } from '../../../core/database/collections.js';
import { cardSnapshot } from '../domain/cardSnapshot.js';

/** Recopie l'état courant des cartes d'une série dans les collections. */
export async function syncItemSnapshots(seriesId, cardIds = null) {
  const owned = await col.items().distinct('cardId', cardIds ? { cardId: { $in: cardIds } } : { seriesId });
  if (!owned.length) return 0;
  const cards = await col.cards().find({ _id: { $in: owned } }).toArray();
  const now = new Date();
  const ops = cards.map((c) => ({
    updateMany: {
      filter: { cardId: c._id },
      update: { $set: { card: cardSnapshot(c), categoryId: c.categoryId ?? null, updatedAt: now } },
    },
  }));
  await bulkWrite(col.items(), ops);
  return ops.length;
}
