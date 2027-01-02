import { Check, Pipette, Sparkles } from 'lucide-react';
import { cx } from '../../../../shared/ui/cx.js';
import { inkOn } from '../../domain/freeCover.js';
import { PAGE_COLORS } from '../../domain/physicalBinder.js';

/** La couleur des pages : quelques teintes courantes, ou celle qu'on relève soi-même. */
export function PageColors({ value, onChange }) {
  const own = value && !PAGE_COLORS.some((c) => c.value === value) ? value : null;
  return (
    <div role="group" aria-label="Couleur des pages" className="flex flex-wrap gap-2">
      {PAGE_COLORS.map((c) => {
        const active = (value ?? null) === c.value;
        return (
          <button
            key={c.label}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(c.value)}
            className="flex w-14 flex-col items-center gap-1 text-[0.72rem] text-[var(--text-2)]"
          >
            <span
              className={cx('grid size-10 place-items-center rounded-lg border border-[var(--line-strong)]', active && 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface-1)]')}
              style={c.value ? { background: c.value, color: inkOn(c.value) } : undefined}
            >
              {active ? <Check className="size-4" /> : !c.value && <Sparkles className="size-4" />}
            </span>
            {c.label}
          </button>
        );
      })}
      <label className="flex w-14 cursor-pointer flex-col items-center gap-1 text-[0.72rem] text-[var(--text-2)]">
        <span
          className={cx('relative grid size-10 place-items-center overflow-hidden rounded-lg border border-dashed border-[var(--line-strong)]', own && 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface-1)]')}
          style={own ? { background: own, color: inkOn(own) } : undefined}
        >
          <Pipette className="size-4" />
          <input
            type="color"
            value={own ?? '#4a5568'}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            aria-label="Une autre couleur de pages"
          />
        </span>
        La mienne
      </label>
    </div>
  );
}
