import { Layers } from 'lucide-react';
import { count } from '../../../shared/format/numbers.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { progressOf } from '../domain/goals.js';
import { levelName, levelsAvailable, nickname } from '../domain/levels.js';

/** Une pastille par fois où la série peut être faite ; en pointillé, celles qu'on n'a pas déclarées. */
export function LevelTabs({ series, level, onLevel, onSettings }) {
  const runs = Math.max(1, series.runs ?? 1);

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-[var(--line)] bg-[var(--surface-2)]/40 px-4 py-3 sm:px-6">
      <span className="text-[0.72rem] uppercase tracking-wide text-faint">Je fais cette série</span>
      <div className="-mx-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-1 hide-scrollbar max-sm:order-last max-sm:basis-full">
        {Array.from({ length: levelsAvailable(series) }, (_, i) => i + 1).map((n) => {
          const { owned, total } = progressOf(series, n);
          const beyond = n > runs;
          return (
            <button
              key={n}
              type="button"
              onClick={() => onLevel(n)}
              title={beyond
                ? `Vous avez de quoi faire la série une ${n}ᵉ fois (${owned} cartes) — déclarez-le dans les réglages`
                : `${owned} / ${count(total)} cartes garnies`}
              className={cx(
                'tabular shrink-0 rounded-xl border px-3 py-1.5 text-left text-[0.78rem] transition-all',
                level === n
                  ? 'border-volt-400/60 bg-volt-400/15 text-accent'
                  : beyond
                    ? 'border-dashed border-[var(--line-strong)] text-[var(--text-3)] hover:text-[var(--text-1)]'
                    : 'border-[var(--line)] bg-[var(--surface-1)] text-[var(--text-2)] hover:border-[var(--line-strong)]',
              )}
            >
              <span className="block font-semibold">{nickname(series, n) ?? levelName(n)}</span>
              <span className="block text-[0.75rem]">{count(owned)} / {count(total)}</span>
            </button>
          );
        })}
      </div>
      <Button variant="ghost" size="sm" onClick={onSettings}>
        <Layers className="size-3.5" /> {runs} fois
      </Button>
    </div>
  );
}
