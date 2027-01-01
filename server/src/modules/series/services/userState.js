import { col } from '../../../core/database/collections.js';
import { boosterOf } from '../domain/booster.js';
import { buildGoalStats, goalsForUser } from '../domain/goalProgress.js';
import { buildStats } from '../domain/stats.js';
import { USER_SERIES_DEFAULTS } from '../domain/userSeries.js';

/** Compteurs vides d'une série qu'on n'a pas encore commencée. */
const emptyStats = (series) => buildStats({
  total: series.totalCards ?? 0,
  catalogValueEur: series.catalogValueEur ?? 0,
  goals: buildGoalStats(series),
});

/**
 * Une série telle que la voit un collectionneur : la fiche du catalogue, plus
 * ses réglages et ses compteurs. La forme reste celle que le client lisait
 * avant le passage à plusieurs comptes (`tracked`, `alias`, `runs`, `stats`…).
 */
export function mergeUserState(series, state, userId) {
  const s = state ?? {};
  const { goalCounts, ...sheet } = series;
  const goals = goalsForUser(series, s.stats);
  return {
    ...sheet,
    tracked: s.tracked ?? USER_SERIES_DEFAULTS.tracked,
    trackedAt: s.trackedAt ?? null,
    alias: s.alias ?? null,
    runs: s.runs ?? 1,
    runLabels: s.runLabels ?? {},
    binder: s.binder ?? null,
    // Les classeurs suivants, quand ils ne ressemblent pas au premier : { 2: { rows, cols… } }.
    binders: s.binders ?? {},
    accueil: s.accueil ?? null,
    // Classeurs favoris : les niveaux marqués d'un cœur (un favori par classeur, pas par série).
    starred: s.starred ?? [],
    theme: s.theme ?? null,
    covers: s.covers ?? {},
    // Le booster effectif ({ size, countRepeats, custom }) : les écrans n'ont pas à connaître le défaut.
    booster: boosterOf(series),
    // Set principal, master set, master ultra set : la règle et la progression de chacun.
    goals,
    // L'objectif que le collectionneur poursuit ; null : la série entière.
    goal: goals.some((g) => g.key === s.goal) ? s.goal : null,
    notes: s.notes ?? series.notes ?? null,
    stats: s.stats ?? emptyStats(series),
    custom: !!series.ownerId,
    isOwner: !!series.ownerId && String(series.ownerId) === String(userId),
  };
}

export async function withUserState(seriesList, userId) {
  if (!seriesList.length) return [];
  const states = await col.userSeries()
    .find({ userId, seriesId: { $in: seriesList.map((s) => s._id) } })
    .toArray();
  const bySeries = new Map(states.map((st) => [String(st.seriesId), st]));
  return seriesList.map((s) => mergeUserState(s, bySeries.get(String(s._id)), userId));
}

export async function userStateOf(userId, seriesId) {
  return col.userSeries().findOne({ userId, seriesId });
}
