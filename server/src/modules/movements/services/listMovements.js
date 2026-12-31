import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { pageMeta, pagination } from '../../../core/http/pagination.js';
import { round2 } from '../../../core/numbers.js';
import { KINDS } from '../domain/kinds.js';

export async function listMovements({ user, scope, query }) {
  const page = pagination(query, { defaultLimit: 25, maxLimit: 200 });
  const userId = user._id;
  const filter = { userId };
  if (scope.categoryId) filter.categoryId = scope.categoryId;

  if (query.kind && KINDS[query.kind]) filter.kind = query.kind;
  if (query.seriesId) {
    const id = oid(query.seriesId, 'série');
    filter.$or = [{ 'out.seriesId': id }, { 'in.seriesId': id }];
  }
  if (query.cardId) {
    const id = oid(query.cardId, 'carte');
    filter.$or = [{ 'out.cardId': id }, { 'in.cardId': id }];
  }
  if (query.active === 'true') filter.cancelled = { $ne: true };

  const [data, total, totals] = await Promise.all([
    // Les exemplaires gardés ne servent qu'à l'annulation.
    col.movements().find(filter, { projection: { 'out.copies': 0, 'out.lost': 0 } }).sort({ at: -1, _id: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.movements().countDocuments(filter),
    col.movements().aggregate([
      { $match: { userId, cancelled: { $ne: true }, ...(scope.categoryId ? { categoryId: scope.categoryId } : {}) } },
      {
        $group: {
          _id: '$kind',
          mouvements: { $sum: 1 },
          cartes: { $sum: '$out.quantity' },
          encaisse: { $sum: { $multiply: [{ $ifNull: ['$priceEur', 0] }, '$out.quantity'] } },
        },
      },
    ]).toArray(),
  ]);

  return {
    data,
    meta: pageMeta(page, total),
    totals: totals.map((t) => ({
      kind: t._id,
      label: KINDS[t._id]?.label ?? t._id,
      mouvements: t.mouvements,
      cartes: t.cartes,
      encaisseEur: round2(t.encaisse),
    })),
  };
}
