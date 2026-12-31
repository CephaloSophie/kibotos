import { cached, userKey } from '../../../core/cache/statsCache.js';
import { col } from '../../../core/database/collections.js';
import { round2 } from '../../../core/numbers.js';
import { resolveMatch, scopeOnly } from './collectionSelection.js';

export async function summarizeCollection(request) {
  const match = await resolveMatch(request);
  const userId = request.user._id;

  if (scopeOnly(match)) {
    const stateMatch = { userId };
    if (request.scope.categoryId) stateMatch.categoryId = request.scope.categoryId;
    const summary = await cached(userKey(userId, 'summary', request.scope.categoryId), async () => {
      const [row] = await col.userSeries().aggregate([
        { $match: stateMatch },
        {
          $group: {
            _id: null,
            distinct: { $sum: { $ifNull: ['$stats.ownedDistinct', 0] } },
            copies: { $sum: { $ifNull: ['$stats.ownedQty', 0] } },
            singles: { $sum: { $ifNull: ['$stats.singles', 0] } },
            duplicatedCards: { $sum: { $ifNull: ['$stats.duplicatedCards', 0] } },
            duplicatedCopies: { $sum: { $ifNull: ['$stats.duplicatedCopies', 0] } },
            value: { $sum: { $ifNull: ['$stats.valueEur', 0] } },
            duplicatedValue: { $sum: { $ifNull: ['$stats.duplicatedValueEur', 0] } },
          },
        },
      ]).toArray();
      return shapeSummary(row);
    });
    return summary;
  }

  const summary = await cached(userKey(userId, 'summary', JSON.stringify(match)), async () => {
    const [row] = await col.items()
      .aggregate([{ $match: match }, { $group: GROUP_SUMMARY }], { allowDiskUse: true })
      .toArray();
    return shapeSummary(row);
  });

  return summary;
}

/**
 * Totaux de la sélection courante, avec le même vocabulaire que les séries :
 * `copies` = `singles` + `duplicatedCopies`.
 *
 * Sans filtre, tout se déduit des compteurs déjà tenus par série : inutile de
 * parcourir la collection.
 */
const GROUP_SUMMARY = {
  _id: null,
  distinct: { $sum: 1 },
  copies: { $sum: '$quantity' },
  singles: { $sum: { $cond: [{ $eq: ['$quantity', 1] }, 1, 0] } },
  duplicatedCards: { $sum: { $cond: [{ $gt: ['$quantity', 1] }, 1, 0] } },
  duplicatedCopies: { $sum: { $cond: [{ $gt: ['$quantity', 1] }, '$quantity', 0] } },
  value: { $sum: { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] } },
  duplicatedValue: {
    $sum: {
      $cond: [
        { $gt: ['$quantity', 1] },
        { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] },
        0,
      ],
    },
  },
};

const shapeSummary = (row) => ({
  distinct: row?.distinct ?? 0,
  copies: row?.copies ?? 0,
  singles: row?.singles ?? 0,
  duplicatedCards: row?.duplicatedCards ?? 0,
  duplicatedCopies: row?.duplicatedCopies ?? 0,
  valueEur: round2(row?.value),
  duplicatedValueEur: round2(row?.duplicatedValue),
});
