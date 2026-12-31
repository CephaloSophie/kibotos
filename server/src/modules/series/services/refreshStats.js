import { loadVisibleSeries } from './loadSeries.js';
import { mergeUserState } from './userState.js';
import { refreshUserSeriesStats } from './userStats.js';

export async function refreshStats({ user, params }) {
  const series = await loadVisibleSeries(params.id, user, { projection: { _id: 1, ownerId: 1, status: 1 } });
  const stats = await refreshUserSeriesStats(user._id, series._id);
  return stats ?? mergeUserState(series, null, user._id).stats;
}
