import { col } from '../../../core/database/collections.js';
import { SERIES_SORTS, STAT_SORTS, STATE_SORTS } from '../domain/seriesListQuery.js';
import { withUserState } from './userState.js';

/** La tête de liste : les séries du collectionneur, dans l'ordre demandé. */
async function headIds({ seriesFilter, stateFilter, sort, status }) {
  if (status === 'empty') return [];
  let rows = [];
  if (sort === 'tracked') {
    rows = await col.userSeries().find({ ...stateFilter, tracked: true }, { projection: { seriesId: 1 } })
      .sort({ name: 1, _id: 1 }).limit(2000).toArray();
  } else if (STAT_SORTS.includes(sort)) {
    rows = await col.userSeries().find({ ...stateFilter, 'stats.ownedQty': { $gt: 0 } }, { projection: { seriesId: 1 } })
      .sort({ ...STATE_SORTS[sort], _id: 1 }).limit(5000).toArray();
  }
  const ids = rows.map((row) => row.seriesId);
  if (!ids.length) return [];
  const visible = await col.series().find({ ...seriesFilter, _id: { $in: ids } }, { projection: { _id: 1 } }).toArray();
  const seen = new Set(visible.map((s) => String(s._id)));
  return ids.filter((id) => seen.has(String(id)));
}

/**
 * Le catalogue. Pour les tris qui dépendent du collectionneur (suivies d'abord,
 * progression, valeur), ses séries viennent en tête, puis le reste par nom.
 */
export async function listCatalogSeries({ userId, seriesFilter, stateFilter, sort = 'tracked', status, page }) {
  const head = await headIds({ seriesFilter, stateFilter, sort, status });
  const started = status === 'empty'
    ? await col.userSeries().distinct('seriesId', { userId, 'stats.ownedDistinct': { $gt: 0 } })
    : [];
  const excluded = [...head, ...started];
  const restFilter = excluded.length ? { ...seriesFilter, _id: { $nin: excluded } } : seriesFilter;

  const shown = head.slice(page.skip, page.skip + page.limit);
  const room = page.limit - shown.length;
  const [headDocs, restDocs, restTotal] = await Promise.all([
    shown.length ? col.series().find({ _id: { $in: shown } }).toArray() : [],
    room > 0
      ? col.series().find(restFilter).sort({ ...(SERIES_SORTS[sort] ?? SERIES_SORTS.name), _id: 1 })
        .skip(Math.max(0, page.skip - head.length)).limit(room).toArray()
      : [],
    col.series().countDocuments(restFilter),
  ]);
  const byId = new Map(headDocs.map((s) => [String(s._id), s]));
  const inOrder = shown.map((id) => byId.get(String(id))).filter(Boolean);
  return { docs: await withUserState([...inOrder, ...restDocs], userId), total: head.length + restTotal };
}
