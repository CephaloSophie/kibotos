import { pageMeta, pagination } from '../../../core/http/pagination.js';
import { attachCategories } from '../../categories/services/categoriesCache.js';
import { ownSeriesFilter, seriesListFilters } from '../domain/seriesListQuery.js';
import { listCatalogSeries } from './listCatalogSeries.js';
import { listOwnSeries } from './listOwnSeries.js';
import { attachPreview } from './seriesPreview.js';

/**
 * Liste des séries visibles du collectionneur, dans la catégorie active.
 *
 * `?withCards=N` attache les N premières cartes de chaque série, pour que la
 * liste montre les séries *avec* leurs cartes et pas seulement des chiffres.
 */
export async function listSeries({ scope, query }) {
  const { userId } = scope;
  const page = pagination(query, { defaultLimit: 24 });
  const { seriesFilter, stateFilter } = seriesListFilters(scope, query);
  const own = ownSeriesFilter(query);
  const { docs, total } = own
    ? await listOwnSeries({ userId, seriesFilter, stateFilter: { ...stateFilter, ...own }, sort: query.sort, page })
    : await listCatalogSeries({ userId, seriesFilter, stateFilter, sort: query.sort, status: query.status, page });

  const data = await attachCategories(docs);
  const preview = Math.min(24, Math.max(0, Number.parseInt(query.withCards, 10) || 0));
  return {
    data: preview && data.length ? await attachPreview(data, preview, userId) : data,
    meta: pageMeta(page, total),
  };
}
