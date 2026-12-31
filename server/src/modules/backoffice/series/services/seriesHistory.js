import { col } from '../../../../core/database/collections.js';
import { pageMeta, pagination } from '../../../../core/http/pagination.js';
import { loadSeries } from './loadCatalogSeries.js';

/** Historique d'une série : la série et ses cartes, qui a fait quoi et quand. */
export async function seriesHistory({ query, params }) {
  const series = await loadSeries(params.id);
  const page = pagination(query, { defaultLimit: 30, maxLimit: 100 });
  const filter = { 'target.seriesId': series._id };
  const [data, total] = await Promise.all([
    col.auditLogs().find(filter).sort({ at: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.auditLogs().countDocuments(filter),
  ]);
  return { data, meta: pageMeta(page, total) };
}
