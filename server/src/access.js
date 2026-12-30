import { col } from './db.js';
import { HttpError, boosterOf, buildStats, oid } from './lib.js';
import { USER_SERIES_DEFAULTS } from './user-stats.js';
import { buildGoalStats, goalsForUser } from './goals.js';

/**
 * Qui voit quoi.
 *
 * Une série est visible d'un collectionneur si elle est **publiée au
 * catalogue** (`ownerId: null`, `status: 'published'`) ou si c'est **sa**
 * série privée (`ownerId` = lui). Un brouillon, une série en validation ou la
 * série privée d'un autre n'existent pas pour lui : on répond 404, pas 403,
 * pour ne pas révéler leur existence.
 *
 * Les cartes portent `ownerId` et `published`, recopiés de leur série : une
 * recherche dans le catalogue reste servie par un index sans jointure.
 */

export const visibleSeriesFilter = (userId) => ({
  $or: [
    { ownerId: null, status: 'published' },
    { ownerId: userId, status: 'published' },
  ],
});

export const visibleCardsFilter = (userId) => ({
  $or: [{ ownerId: null, published: true }, { ownerId: userId }],
});

export function canSeeSeries(series, user) {
  if (!series || !user) return false;
  if (series.ownerId) return String(series.ownerId) === String(user._id);
  return series.status === 'published';
}

export function canSeeCard(card, user) {
  if (!card || !user) return false;
  if (card.ownerId) return String(card.ownerId) === String(user._id);
  return card.published === true;
}

export async function loadVisibleSeries(id, user, options = {}) {
  const series = await col.series().findOne({ _id: oid(id, 'série') }, options);
  if (!canSeeSeries(series, user)) throw new HttpError(404, 'Série introuvable');
  return series;
}

/** Série privée du collectionneur : la seule qu'il puisse modifier ou supprimer. */
export async function loadOwnSeries(id, user) {
  const series = await col.series().findOne({ _id: oid(id, 'série') });
  if (!canSeeSeries(series, user)) throw new HttpError(404, 'Série introuvable');
  if (String(series.ownerId ?? '') !== String(user._id)) {
    throw new HttpError(403, 'Cette série appartient au catalogue : seule l\'administration la modifie');
  }
  return series;
}

/* -------------------------------------------- état propre au collectionneur */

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
  const { goalCounts, ...fiche } = series;
  const goals = goalsForUser(series, s.stats);
  return {
    ...fiche,
    tracked: s.tracked ?? USER_SERIES_DEFAULTS.tracked,
    trackedAt: s.trackedAt ?? null,
    alias: s.alias ?? null,
    runs: s.runs ?? 1,
    runLabels: s.runLabels ?? {},
    binder: s.binder ?? null,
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

/* -------------------------------------------------------------- catégories */

let categoriesCache = { at: 0, list: [] };

/** Catégories (toutes), gardées 30 s : elles changent rarement. */
export async function categoriesById() {
  if (Date.now() - categoriesCache.at > 30_000) {
    categoriesCache = {
      at: Date.now(),
      list: await col.categories().find({}, {
        projection: { name: 1, slug: 1, publisher: 1, icon: 1, color: 1, status: 1, order: 1 },
      }).toArray(),
    };
  }
  return new Map(categoriesCache.list.map((c) => [String(c._id), c]));
}

export function forgetCategories() {
  categoriesCache = { at: 0, list: [] };
}

/** Ajoute `category: { _id, name, slug, icon, color }` à chaque série. */
export async function attachCategories(seriesList) {
  const map = await categoriesById();
  return seriesList.map((s) => {
    const c = s.categoryId ? map.get(String(s.categoryId)) : null;
    return { ...s, category: c ? { _id: c._id, name: c.name, slug: c.slug, icon: c.icon ?? null, color: c.color ?? null } : null };
  });
}
