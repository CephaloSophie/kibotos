import { round2 } from '../../../core/numbers.js';

/** Ce qu'une série range en classeur, d'après ses niveaux déjà calculés. */
export function binderOf(series) {
  const runs = Math.max(1, series.runs ?? 1);
  const levels = series.stats?.levels ?? [];
  let copies = 0;
  let value = 0;
  for (const l of levels) {
    if (l.level <= runs) {
      copies += l.owned;
      value += l.valueEur ?? 0;
    }
  }
  const owned = series.stats?.ownedQty ?? 0;
  return {
    runs,
    copies,
    value: round2(value),
    capacity: runs * (series.totalCards ?? 0),
    extras: Math.max(0, owned - copies),
    extrasValue: round2((series.stats?.valueEur ?? 0) - value),
  };
}

/*
 * Les séries d'un collectionneur se lisent dans `userSeries` : niveaux,
 * nombre de fois et compteurs y sont déjà, avec nom et code recopiés.
 */
export const SERIES_FIELDS = {
  seriesId: 1, name: 1, setNumber: 1, language: 1, totalCards: 1, stats: 1, runs: 1,
  alias: 1, runLabels: 1, tracked: 1, custom: 1,
};

export const stateMatch = (req) => {
  const match = { userId: req.user._id };
  if (req.scope.categoryId) match.categoryId = req.scope.categoryId;
  return match;
};
