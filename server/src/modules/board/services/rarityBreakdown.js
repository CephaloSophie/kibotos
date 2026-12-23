import { cached, userKey } from '../../../core/cache/statsCache.js';
import { col } from '../../../core/database/collections.js';
import { round2 } from '../../../core/numbers.js';

/** Répartition par rareté sur la collection possédée. */
export async function rarityBreakdown({ scope }) {
  const { userId, categoryId } = scope;
  const match = { userId };
  if (categoryId) match.categoryId = categoryId;
  const data = await cached(userKey(userId, 'rarities', categoryId), () => col.items().aggregate([
    { $match: match },
    {
      $group: {
        _id: { $ifNull: ['$card.rarity', 'Inconnue'] },
        cards: { $sum: 1 },
        copies: { $sum: '$quantity' },
        valueEur: { $sum: { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] } },
      },
    },
    { $sort: { copies: -1, _id: 1 } },
  ], { allowDiskUse: true }).toArray());
  return { data: data.map((d) => ({ rarity: d._id, cards: d.cards, copies: d.copies, valueEur: round2(d.valueEur) })) };
}
