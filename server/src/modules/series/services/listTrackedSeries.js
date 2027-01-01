import { col } from '../../../core/database/collections.js';
import { BINDER_QUOTA_MAX } from '../../binders/services/binderQuota.js';
import { visibleSeriesFilter } from '../domain/visibility.js';
import { mergeUserState } from './userState.js';

/** Séries suivies, pour les sélecteurs — léger et non paginé : autant qu'un compte peut en tenir. */
export async function listTrackedSeries({ scope }) {
  const { userId, categoryId } = scope;
  const filter = { userId, tracked: true };
  if (categoryId) filter.categoryId = categoryId;
  const states = await col.userSeries().find(filter).sort({ name: 1 }).limit(BINDER_QUOTA_MAX).toArray();
  const series = states.length
    ? await col.series().find(
      { ...visibleSeriesFilter(userId), _id: { $in: states.map((s) => s.seriesId) } },
      {
        projection: {
          name: 1, setNumber: 1, code: 1, language: 1, totalCards: 1, logo: 1, ownerId: 1,
          categoryId: 1, catalogValueEur: 1, imageBaseDir: 1, goals: 1, goalCounts: 1,
        },
      },
    ).toArray()
    : [];
  const byId = new Map(series.map((s) => [String(s._id), s]));
  const data = states
    .filter((st) => byId.has(String(st.seriesId)))
    .map((st) => mergeUserState(byId.get(String(st.seriesId)), st, userId));
  return { data };
}
