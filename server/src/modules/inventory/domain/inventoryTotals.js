import { round2 } from '../../../core/numbers.js';
import { binderOf } from './binderShare.js';

const sum = (rows, pick) => rows.reduce((total, row) => total + (pick(row) ?? 0), 0);
const count = (rows, test) => rows.filter(test).length;
const isStarted = (series) => (series.stats?.ownedDistinct ?? 0) > 0;
const isComplete = (series) => (series.totalCards ?? 0) > 0 && (series.stats?.ownedDistinct ?? 0) >= series.totalCards;

/** Les compteurs d'ensemble, additionnés depuis ceux que chaque série tient déjà. */
export function inventoryTotals(series) {
  const binders = series.map(binderOf);
  const stat = (field) => sum(series, (s) => s.stats?.[field]);
  const catalog = sum(series, (s) => s.totalCards);
  const owned = stat('ownedDistinct');
  const inBinders = sum(binders, (b) => b.copies);
  const capacity = sum(binders, (b) => b.capacity);
  const started = count(series, isStarted);
  const custom = count(series, (s) => s.custom);

  return {
    cards: {
      catalog,
      owned,
      copies: stat('ownedQty'),
      singles: stat('singles'),
      duplicatedCards: stat('duplicatedCards'),
      duplicatedCopies: stat('duplicatedCopies'),
      missing: Math.max(0, catalog - owned),
    },
    binder: {
      copies: inBinders,
      capacity,
      missing: Math.max(0, capacity - inBinders),
      valueEur: round2(sum(binders, (b) => b.value)),
    },
    extras: { copies: sum(binders, (b) => b.extras), valueEur: round2(sum(binders, (b) => b.extrasValue)) },
    series: {
      total: series.length,
      tracked: count(series, (s) => s.tracked),
      owned: started,
      empty: series.length - started,
      complete: count(series, isComplete),
      known: series.length - custom,
      custom,
    },
    value: { ownedEur: round2(stat('valueEur')), catalogEur: round2(stat('catalogValueEur')) },
  };
}
