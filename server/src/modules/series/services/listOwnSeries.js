import { col } from '../../../core/database/collections.js';
import { STATE_SORTS } from '../domain/seriesListQuery.js';
import { mergeUserState } from './userState.js';

/** « Mes séries » se lisent dans `userSeries`, qui recopie nom, code et compteurs : un seul index. */
export async function listOwnSeries({ userId, seriesFilter, stateFilter, sort, page }) {
  const [states, total] = await Promise.all([
    col.userSeries().find(stateFilter).sort({ ...(STATE_SORTS[sort] ?? STATE_SORTS.name), _id: 1 })
      .skip(page.skip).limit(page.limit).toArray(),
    col.userSeries().countDocuments(stateFilter),
  ]);
  const series = await col.series().find({ ...seriesFilter, _id: { $in: states.map((s) => s.seriesId) } }).toArray();
  const byId = new Map(series.map((s) => [String(s._id), s]));
  const docs = states
    .filter((state) => byId.has(String(state.seriesId)))
    .map((state) => mergeUserState(byId.get(String(state.seriesId)), state, userId));
  return { docs, total };
}
