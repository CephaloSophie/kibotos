import { progressOf } from './goals.js';

const roundedShare = (owned, total) => (total ? Math.round((owned / total) * 1000) / 10 : 0);

/**
 * Les mesures suivent le niveau regardé : au niveau 2, « garnies » compte les
 * cartes détenues au moins deux fois. `counts` (le niveau et l'objectif
 * demandés, calculés par le serveur) l'emporte sur les compteurs de la série,
 * connus plus tôt.
 *
 * Avec un objectif, ce qui manque et le pourcentage se comptent en exemplaires
 * à réunir (`goal.owned` sur `goal.total`) : la reverse d'une carte déjà
 * détenue en est un.
 */
export function seriesMeasures(series, counts, level) {
  const stats = series.stats ?? {};
  const own = progressOf(series, level);
  const { goal } = own;
  const total = goal ? goal.cards : series.totalCards ?? counts?.all ?? 0;
  const owned = counts?.owned ?? own.owned;
  return {
    total,
    owned,
    missing: goal ? own.missing : counts?.missing ?? own.missing,
    copies: counts?.copies ?? stats.ownedQty ?? 0,
    singles: counts?.singles ?? stats.singles ?? 0,
    duplicatedCopies: counts?.duplicatedCopies ?? stats.duplicatedCopies ?? 0,
    duplicatedCards: counts?.duplicates ?? stats.duplicatedCards ?? 0,
    completion: goal ? own.completion : roundedShare(owned, total),
    allCopies: stats.ownedQty ?? 0,
    valueEur: level > 1 ? own.valueEur : stats.valueEur,
    catalogValueEur: stats.catalogValueEur,
    goal: goal ? { name: goal.name, short: goal.short, owned: own.owned, total: own.total } : null,
  };
}
