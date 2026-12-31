import { col } from '../../../core/database/collections.js';

/** Des cartes du catalogue, avec ce que le collectionneur en possède. */
export async function withOwnership(cards, userId) {
  const items = await col.items()
    .find({ userId, cardId: { $in: cards.map((card) => card._id) } })
    .project({ cardId: 1, quantity: 1, tags: 1, favoriteIds: 1, lastAcquiredAt: 1 })
    .toArray();
  const itemOf = new Map(items.map((item) => [String(item.cardId), item]));
  return cards.map((card) => {
    const item = itemOf.get(String(card._id));
    const quantity = item?.quantity ?? 0;
    return {
      ...card,
      quantity,
      owned: quantity > 0,
      tags: item?.tags ?? [],
      favoriteIds: item?.favoriteIds ?? [],
      lastAcquiredAt: item?.lastAcquiredAt ?? null,
    };
  });
}
