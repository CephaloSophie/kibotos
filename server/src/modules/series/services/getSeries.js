import { col } from '../../../core/database/collections.js';
import { attachCategories } from '../../categories/services/categoriesCache.js';
import { loadVisibleSeries } from './loadSeries.js';
import { mergeUserState, userStateOf } from './userState.js';

export async function getSeries({ user, params }) {
  const series = await loadVisibleSeries(params.id, user);
  const state = await userStateOf(user._id, series._id);
  const rarities = await col.cards().distinct('rarity', { seriesId: series._id });
  const [withCategory] = await attachCategories([mergeUserState(series, state, user._id)]);
  return { ...withCategory, rarities: rarities.filter(Boolean).sort() };
}
