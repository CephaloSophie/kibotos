import { col } from '../../../../core/database/collections.js';
import { round2 } from '../../../../core/numbers.js';
import { attachCategories } from '../../../categories/services/categoriesCache.js';
import { STATUS_LABELS } from '../../../review/domain/statusLabels.js';
import { rightsOn } from '../domain/seriesRights.js';
import { loadSeries } from './loadCatalogSeries.js';

export async function getCatalogSeries({ user, params }) {
  const series = await loadSeries(params.id);
  const [withCategory] = await attachCategories([series]);
  const [counts] = await col.cards().aggregate([
    { $match: { seriesId: series._id } },
    {
      $group: {
        _id: null,
        cards: { $sum: 1 },
        withoutImage: { $sum: { $cond: [{ $or: [{ $eq: ['$image', null] }, { $not: ['$image'] }] }, 1, 0] } },
        withoutPrice: { $sum: { $cond: [{ $eq: [{ $ifNull: ['$basePriceEur', null] }, null] }, 1, 0] } },
        value: { $sum: { $ifNull: ['$priceEur', 0] } },
      },
    },
  ]).toArray();
  const [collectors, review] = await Promise.all([
    col.userSeries().countDocuments({ seriesId: series._id, 'stats.ownedQty': { $gt: 0 } }),
    series.review?._id ? col.reviews().findOne({ _id: series.review._id }) : null,
  ]);
  const rarities = (await col.cards().distinct('rarity', { seriesId: series._id })).filter(Boolean).sort();

  return {
    ...withCategory,
    statusLabel: STATUS_LABELS[series.status] ?? series.status,
    counts: {
      cards: counts?.cards ?? 0,
      withoutImage: counts?.withoutImage ?? 0,
      withoutPrice: counts?.withoutPrice ?? 0,
      valueEur: round2(counts?.value),
      collectors,
    },
    rarities,
    reviewDoc: review,
    rights: rightsOn(user, series),
  };
}
