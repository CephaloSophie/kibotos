import { recomputeUserStats } from '../../series/services/userStats.js';

/** Remise à plat des compteurs du collectionneur. */
export async function recomputeCounters({ user }) {
  const series = await recomputeUserStats(user._id);
  return { series };
}
