import { cached, userKey } from '../../../core/cache/statsCache.js';
import { col } from '../../../core/database/collections.js';
import { round2 } from '../../../core/numbers.js';

/**
 * Répartition des doublons, pour alimenter les filtres du module « Doublons » :
 * par série, et par niveau de duplication (2 fois, 3 fois, 4 fois…).
 *
 * Les niveaux sont cumulatifs : le niveau 3 compte les cartes détenues au
 * moins 3 fois, donc une carte en 4 exemplaires apparaît aux niveaux 2, 3 et 4.
 */
export async function duplicateFacets({ user, scope }) {
  const base = { userId: user._id, quantity: { $gt: 1 } };
  if (scope.categoryId) base.categoryId = scope.categoryId;
  const facets = await cached(userKey(user._id, 'dup', scope.categoryId), async () => {
    const [bySeries, byQuantity] = await Promise.all([
      col.items().aggregate([
        { $match: base },
        {
          $group: {
            _id: '$seriesId',
            setNumber: { $first: '$setNumber' },
            name: { $first: '$card.seriesName' },
            cards: { $sum: 1 },
            copies: { $sum: '$quantity' },
            value: { $sum: { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] } },
            maxCopies: { $max: '$quantity' },
          },
        },
        { $sort: { copies: -1 } },
        { $limit: 300 },
      ], { allowDiskUse: true }).toArray(),

      col.items().aggregate([
        { $match: base },
        { $group: { _id: '$quantity', cards: { $sum: 1 }, copies: { $sum: '$quantity' } } },
        { $sort: { _id: 1 } },
      ], { allowDiskUse: true }).toArray(),
    ]);

    const maxCopies = byQuantity.reduce((m, r) => Math.max(m, r._id ?? 0), 0);
    const levels = [];
    for (let min = 2; min <= maxCopies; min += 1) {
      const rows = byQuantity.filter((r) => (r._id ?? 0) >= min);
      levels.push({
        minCopies: min,
        cards: rows.reduce((n, r) => n + r.cards, 0),
        copies: rows.reduce((n, r) => n + r.copies, 0),
      });
    }

    return {
      maxCopies,
      levels,
      series: bySeries.map((s) => ({
        seriesId: s._id,
        setNumber: s.setNumber,
        name: s.name ?? `Série ${s.setNumber}`,
        cards: s.cards,
        copies: s.copies,
        maxCopies: s.maxCopies,
        valueEur: round2(s.value),
      })),
    };
  });

  return facets;
}
