import { Target } from 'lucide-react';
import { count, levelName } from '../api.js';
import { progressOf } from '../goals.js';
import { ProgressBar, cx } from './ui.jsx';

/**
 * Quel objectif de la série on poursuit : toute la série, son set principal,
 * son master set, son master ultra set — chacun avec son avancement. Le choix
 * est gardé sur le compte : le classeur, le pourcentage et les manquantes le
 * suivent, ici comme sur le téléphone. Une série sans objectif n'affiche rien.
 */
export function GoalPicker({ series, level = 1, onChoose, busy }) {
  if (!series?.goals?.length) return null;
  const options = [
    { key: null, name: 'Toute la série', note: 'Chaque carte compte une fois', ...progressOf(series, level, null) },
    ...series.goals.map((g) => ({ ...progressOf(series, level, g.key), key: g.key, name: g.name, note: g.note })),
  ];
  const active = options.find((o) => o.key === series.goal) ?? options[0];

  return (
    <div className="border-t border-[var(--line)] px-4 py-3 sm:px-6">
      <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="inline-flex items-center gap-1.5 text-[0.72rem] uppercase tracking-wide text-faint">
          <Target className="size-3.5" /> Mon objectif
        </span>
        {active.note && <span className="text-[0.76rem] text-muted">{active.note}</span>}
      </div>
      <div role="radiogroup" aria-label="Mon objectif" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 hide-scrollbar sm:grid sm:grid-cols-4 sm:overflow-visible">
        {options.map((o) => {
          const on = o === active;
          return (
            <button
              key={o.key ?? 'all'}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={busy}
              onClick={() => !on && onChoose(o.key)}
              title={o.note ?? undefined}
              className={cx(
                'min-h-11 min-w-[10.5rem] shrink-0 rounded-xl border px-3 py-2 text-left transition-colors sm:min-w-0',
                on
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-1)]'
                  : 'border-[var(--line)] bg-[var(--surface-1)] text-[var(--text-2)] hover:border-[var(--line-strong)]',
              )}
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate text-[0.82rem] font-semibold">{o.name}</span>
                <span className="tabular text-[0.82rem] font-semibold">{Math.floor(o.completion)} %</span>
              </span>
              <ProgressBar value={o.completion} tone={o.completion >= 100 ? 'mint' : 'volt'} className="my-1.5" />
              <span className="tabular block truncate text-[0.74rem] text-muted">
                {count(o.owned)} / {count(o.total)} · {o.missing > 0 ? `${count(o.missing)} à trouver` : 'complet'}
              </span>
            </button>
          );
        })}
      </div>
      {level > 1 && series.goals.some((g) => g.total !== g.cards) && (
        <p className="mt-1.5 text-[0.74rem] text-faint">{levelName(level)} : une carte compte une fois, les tirages se suivent dans le premier classeur.</p>
      )}
    </div>
  );
}

/** « Reverse à trouver » : la carte est là, pas tous les tirages que l'objectif demande. */
export const missingPrintings = (card) => {
  const list = (card?.quantity ?? 0) > 0 ? card.goalMissing ?? [] : [];
  return list.length ? list.join(', ') : null;
};
