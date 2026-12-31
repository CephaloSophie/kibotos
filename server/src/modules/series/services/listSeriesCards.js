import { col } from '../../../core/database/collections.js';
import { pageMeta, pagination } from '../../../core/http/pagination.js';
import { round2 } from '../../../core/numbers.js';
import { itemLookup } from '../../cards/domain/itemLookup.js';
import { levelFields, ownershipFields, ownershipFilters, sortStage } from '../../collection/domain/ownershipQuery.js';
import { goalCardsMatch, goalStages } from '../domain/goalQuery.js';
import { parseGoalKey } from '../domain/goals.js';
import { parseLevel } from '../domain/levels.js';
import { loadVisibleSeries } from './loadSeries.js';

/** Les cartes d'une série, filtrées, triées et paginées ; `?goal=` : celles d'un objectif seulement. */
export async function listSeriesCards({ user, query, params }) {
  const series = await loadVisibleSeries(params.id, user, { projection: { _id: 1, ownerId: 1, status: 1, goals: 1 } });
  const seriesId = series._id;
  const page = pagination(query);
  const level = parseLevel(query.level);
  const goal = parseGoalKey(query.goal, series);
  const { stages, filter } = ownershipFilters(query, { level, goal });
  const { sort, key, dir } = sortStage(query);

  const pipeline = [
    { $match: { seriesId, ...goalCardsMatch(goal) } },
    itemLookup(user._id, { quantity: 1, tags: 1, favoriteIds: 1, copies: 1, firstAcquiredAt: 1, lastAcquiredAt: 1, note: 1 }),
    { $addFields: { item: { $first: '$item' } } },
    { $addFields: ownershipFields },
    { $addFields: levelFields(level) },
    ...goalStages(goal, level),
    ...stages,
    { $project: { item: 0, illustratorSearch: 0, goalVersions: 0, goalHeld: 0 } },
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
    meta: { ...pageMeta(page, total), filter, sort: key, dir, level, goal },
    selectionValueEur: round2(result?.value?.[0]?.v),
  };
}
