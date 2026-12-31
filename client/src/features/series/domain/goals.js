import { levelStats } from './levels.js';

/*
 * Objectifs d'une série : set principal, master set, master ultra set. Le
 * serveur dit lesquels existent et en fait les comptes ; ici, on lit la
 * progression à afficher.
 */

/** L'objectif `key` de la série — par défaut celui que le collectionneur poursuit —, ou null. */
export const goalOf = (series, key = series?.goal) => (key ? series?.goals?.find((g) => g.key === key) ?? null : null);

/**
 * Où en est un classeur, pour l'objectif poursuivi : `{ owned, total, missing,
 * completion, valueEur, goal }`. Sans objectif, ce sont les compteurs du
 * niveau, inchangés.
 */
export function progressOf(series, level = 1, key = series?.goal) {
  const base = levelStats(series, level);
  const goal = goalOf(series, key);
  if (!goal) return { ...base, total: series?.totalCards ?? 0, goal: null };
  const at = goal.levels?.find((l) => l.level === level)
    ?? { owned: 0, total: level === 1 ? goal.total : goal.cards, completion: 0 };
  return { ...base, owned: at.owned, total: at.total, missing: at.total - at.owned, completion: at.completion, goal };
}
