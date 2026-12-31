import { invalidateStats } from '../../../core/cache/statsCache.js';
import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { assertBinderRoom } from '../../binders/services/binderQuota.js';
import { attachCategories } from '../../categories/services/categoriesCache.js';
import { parseSeriesSettings } from '../domain/seriesSettings.js';
import { editOwnSeries } from './editOwnSeries.js';
import { loadVisibleSeries } from './loadSeries.js';
import { setUserState } from './setUserState.js';
import { mergeUserState, userStateOf } from './userState.js';
import { refreshUserSeriesStats } from './userStats.js';

/** Suivre une série, ou la faire une fois de plus, prend un classeur : refusé avant toute écriture. */
async function assertAllowed(user, seriesId, settings) {
  if (settings.tracked !== undefined || settings.runs !== undefined) {
    await assertBinderRoom(user, seriesId, { tracked: settings.tracked, runs: settings.runs });
  }
  if (settings.accueil) {
    const tracked = settings.tracked ?? (await userStateOf(user._id, seriesId))?.tracked;
    if (!tracked) throw new HttpError(400, 'Suivez d\'abord la série : seul un classeur de « Mes séries » peut être celui de l\'accueil');
  }
}

/** Un seul classeur d'accueil par collection (catégorie), et jamais celui d'une série qu'on ne suit plus. */
async function keepOneHome(userId, series, settings, state) {
  if (settings.accueil) {
    await col.userSeries().updateMany(
      { userId, categoryId: series.categoryId ?? null, seriesId: { $ne: series._id }, accueil: { $gte: 1 } },
      { $set: { accueil: null, updatedAt: new Date() } },
    );
  }
  if (settings.tracked === false && state.accueil) {
    await col.userSeries().updateOne({ _id: state._id }, { $set: { accueil: null } });
  }
}

/**
 * Réglages d'une série.
 *
 * Le vrai nom (`name`) vient du catalogue : il reste affiché partout et n'est
 * modifiable que sur une série privée, créée par le collectionneur. Ce que
 * chacun peut toujours changer, **pour lui seul**, vit dans `userSeries`
 * (`domain/seriesSettings.js`).
 */
export async function updateSeries({ user, params, body }) {
  const userId = user._id;
  const series = await loadVisibleSeries(params.id, user);
  const settings = parseSeriesSettings(body, series, await userStateOf(userId, series._id));
  await assertAllowed(user, series._id, settings);
  Object.assign(series, await editOwnSeries(series, user, body));

  const state = await setUserState(userId, series, settings);
  await keepOneHome(userId, series, settings, state);
  if (!state.stats) await refreshUserSeriesStats(userId, series._id);
  invalidateStats(userId);

  const [updated] = await attachCategories([mergeUserState(series, await userStateOf(userId, series._id), userId)]);
  return updated;
}
