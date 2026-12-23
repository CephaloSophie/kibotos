import { col } from '../../../core/database/collections.js';
import { round2 } from '../../../core/numbers.js';
import { copiesValue } from '../domain/boardFacets.js';
import { ownedCard } from '../domain/ownedCard.js';

const SUMMARY = [
  {
    $facet: {
      sums: [{ $group: { _id: null, cards: { $sum: 1 }, copies: { $sum: '$quantity' }, valueEur: copiesValue } }],
      top: [{ $sort: { 'card.priceEur': -1, _id: 1 } }, { $limit: 1 }],
    },
  },
];

/** Chaque liste de favoris, réduite à ce qu'elle contient dans le périmètre. */
export async function favoriteSummaries(userId, match) {
  const lists = await col.favorites().find({ userId }).sort({ createdAt: 1, _id: 1 }).limit(24).toArray();
  return Promise.all(lists.map(async (list) => {
    const [found] = await col.items().aggregate([{ $match: { ...match, favoriteIds: list._id } }, ...SUMMARY]).toArray();
    const sums = found?.sums?.[0];
    return {
      _id: list._id,
      name: list.name,
      color: list.color ?? null,
      emoji: list.emoji ?? null,
      cards: sums?.cards ?? 0,
      copies: sums?.copies ?? 0,
      valueEur: round2(sums?.valueEur),
      top: ownedCard(found?.top?.[0]),
    };
  }));
}
