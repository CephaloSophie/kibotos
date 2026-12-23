import { col } from '../../../core/database/collections.js';
import { pageMeta, pagination } from '../../../core/http/pagination.js';
import { round2 } from '../../../core/numbers.js';
import { itemLookup } from '../../cards/domain/itemLookup.js';
import { levelFields, ownershipFields, ownershipFilters, sortStage } from '../../collection/domain/ownershipQuery.js';
import { parseLevel } from '../domain/levels.js';
import { loadVisibleSeries } from './loadSeries.js';

export async function listSeriesCards({ user, query, params }) {
  const series = await loadVisibleSeries(params.id, user, { projection: { _id: 1, ownerId: 1, status: 1 } });
  const seriesId = series._id;
  const page = pagination(query);
  const level = parseLevel(query.level);
  const { stages, filter } = ownershipFilters(query, { level });
  const { sort, key, dir } = sortStage(query);

  const pipeline = [
    { $match: { seriesId } },
    itemLookup(user._id, { quantity: 1, tags: 1, favoriteIds: 1, copies: 1, firstAcquiredAt: 1, lastAcquiredAt: 1, note: 1 }),
    { $addFields: { item: { $first: '$item' } } },
    { $addFields: ownershipFields },
    { $addFields: levelFields(level) },
    ...stages,
    { $project: { item: 0, illustratorSearch: 0 } },
    {
      $facet: {
        data: [{ $sort: sort }, { $skip: page.skip }, { $limit: page.limit }],
        total: [{ $count: 'n' }],
        value: [{ $group: { _id: null, v: { $sum: { $multiply: [{ $ifNull: ['$priceEur', 0] }, { $max: ['$quantity', 1] }] } } } }],
      },
    },
  ];

  const [result] = await col.cards().aggregate(pipeline, { allowDiskUse: true }).toArray();
  const total = result?.total?.[0]?.n ?? 0;

  return {
    data: result?.data ?? [],
    meta: { ...pageMeta(page, total), filter, sort: key, dir, level },
    selectionValueEur: round2(result?.value?.[0]?.v),
  };
}
