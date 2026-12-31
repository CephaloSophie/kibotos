import { invalidateStats } from '../../../core/cache/statsCache.js';
import { bulkWrite } from '../../../core/database/bulkWrite.js';
import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { round2 } from '../../../core/numbers.js';
import { syncSeriesIdentifiers } from '../../cards/services/syncSeriesIdentifiers.js';
import { syncSeriesGoals } from './seriesGoals.js';
import { recomputeSeriesForAllUsers, recomputeUserStats } from './userStats.js';

/**
 * Remet à jour ce qu'une série dit d'elle-même (nombre de cartes, valeur du
 * catalogue), puis les compteurs de chaque collectionneur concerné.
 */
export async function refreshSeriesCatalog(seriesId) {
  await refreshSeriesTotals(seriesId);
  return recomputeSeriesForAllUsers(seriesId);
}

/** La part qui ne coûte que les cartes de la série : identifiants, objectifs, nombre de cartes, valeur. */
export async function refreshSeriesTotals(seriesId) {
  const _id = oid(seriesId, 'série');
  // Appelée après chaque écriture du catalogue : l'identifiant suit le code,
  // la langue et les numéros, quel que soit le chemin de la modification.
  await syncSeriesIdentifiers(_id);
  await syncSeriesGoals(_id);
  const [row] = await col.cards().aggregate([
    { $match: { seriesId: _id } },
    { $group: { _id: null, total: { $sum: 1 }, value: { $sum: { $ifNull: ['$priceEur', 0] } } } },
  ]).toArray();
  await col.series().updateOne({ _id }, {
    $set: {
      totalCards: row?.total ?? 0,
      catalogValueEur: round2(row?.value),
    },
  });
}

/** Tout, pour tout le monde : séries du catalogue puis chaque collectionneur. */
export async function recomputeAllStats() {
  const totals = await col.cards().aggregate([
    { $group: { _id: '$seriesId', total: { $sum: 1 }, value: { $sum: { $ifNull: ['$priceEur', 0] } } } },
  ], { allowDiskUse: true }).toArray();
  const ops = totals.map((t) => ({
    updateOne: {
      filter: { _id: t._id },
      update: { $set: { totalCards: t.total, catalogValueEur: round2(t.value) } },
    },
  }));
  await bulkWrite(col.series(), ops);

  const owners = new Set([
    ...(await col.items().distinct('userId')).filter(Boolean).map(String),
    ...(await col.userSeries().distinct('userId')).filter(Boolean).map(String),
  ]);
  for (const id of owners) await recomputeUserStats(oid(id));
  invalidateStats();
  return { series: totals.length, users: owners.size };
}
