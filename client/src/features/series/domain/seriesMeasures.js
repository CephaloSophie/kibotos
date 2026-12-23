import { levelStats } from './levels.js';

/**
 * Les mesures suivent le niveau regardé : au niveau 2, « garnies » compte les
 * cartes détenues au moins deux fois. `counts` (le niveau demandé, calculé par
 * le serveur) l'emporte sur les compteurs de la série, connus plus tôt.
 */
export function seriesMeasures(series, counts, level) {
  const stats = series.stats ?? {};
  const own = levelStats(series, level);
  const total = series.totalCards ?? counts?.all ?? 0;
  const owned = counts?.owned ?? own.owned;
  return {
    total,
    owned,
    missing: counts?.missing ?? own.missing,
    copies: counts?.copies ?? stats.ownedQty ?? 0,
    singles: counts?.singles ?? stats.singles ?? 0,
    duplicatedCopies: counts?.duplicatedCopies ?? stats.duplicatedCopies ?? 0,
    duplicatedCards: counts?.duplicates ?? stats.duplicatedCards ?? 0,
    completion: total ? Math.round((owned / total) * 1000) / 10 : 0,
    allCopies: stats.ownedQty ?? 0,
    valueEur: level > 1 ? own.valueEur : stats.valueEur,
    catalogValueEur: stats.catalogValueEur,
  };
}
