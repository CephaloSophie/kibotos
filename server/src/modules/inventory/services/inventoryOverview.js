import { cached, userKey } from '../../../core/cache/statsCache.js';
import { col } from '../../../core/database/collections.js';
import { SERIES_FIELDS, stateMatch } from '../domain/binderShare.js';
import { inventoryTotals } from '../domain/inventoryTotals.js';

/** Exemplaires sortis, par nature : échanges, dons, ventes, pertes. */
async function movedCopies(userId) {
  const rows = await col.movements().aggregate([
    { $match: { userId, cancelled: { $ne: true } } },
    { $group: { _id: '$kind', n: { $sum: '$out.quantity' } } },
  ]).toArray();
  return { trade: 0, gift: 0, sale: 0, loss: 0, ...Object.fromEntries(rows.map((row) => [row._id, row.n])) };
}

async function sessionsSummary(userId) {
  const [open, [last = null]] = await Promise.all([
    col.inventories().countDocuments({ userId, status: 'open' }),
    col.inventories().find({ userId, status: 'closed' }).sort({ closedAt: -1 }).limit(1)
      .project({ closedAt: 1, scope: 1, seriesName: 1, result: 1 }).toArray(),
  ]);
  return { open, last };
}

/** Les compteurs d'ensemble de l'inventaire. */
export async function inventoryOverview(request) {
  const userId = request.user._id;
  return cached(userKey(userId, 'inventory', 'overview', request.scope.categoryId), async () => {
    const [series, movements, sessions] = await Promise.all([
      col.userSeries().find(stateMatch(request), { projection: SERIES_FIELDS }).toArray(),
      movedCopies(userId),
      sessionsSummary(userId),
    ]);
    return { ...inventoryTotals(series), movements, sessions };
  });
}
