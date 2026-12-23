import { col } from '../../../core/database/collections.js';
import { round2 } from '../../../core/numbers.js';

/** Listes de favoris du collectionneur + nombre de cartes et valeur de chacune. */
export async function listFavorites({ user }) {
  const userId = user._id;
  const lists = await col.favorites().find({ userId }).sort({ order: 1, name: 1 }).toArray();

  // Une agrégation par liste : le $match est servi par l'index { userId, favoriteIds },
  // là où un $unwind global parcourrait toute la collection.
  const totals = await Promise.all(lists.map(async (l) => {
    const [row] = await col.items().aggregate([
      { $match: { userId, favoriteIds: l._id } },
      {
        $group: {
          _id: null,
          cards: { $sum: 1 },
          copies: { $sum: '$quantity' },
          value: { $sum: { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] } },
        },
      },
    ]).toArray();
    return row ?? { cards: 0, copies: 0, value: 0 };
  }));

  return {
    data: lists.map((l, i) => ({
      ...l,
      cards: totals[i].cards,
      copies: totals[i].copies,
      valueEur: round2(totals[i].value),
    })),
  };
}
