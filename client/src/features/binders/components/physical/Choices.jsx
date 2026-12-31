import { cx } from '../../../../shared/ui/cx.js';

/** Un choix parmi quelques-uns, écrits en toutes lettres. */
export function Choices({ label, options, value, onChange }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = (value ?? null) === o.value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            title={o.hint}
            onClick={() => onChange(o.value)}
            className={cx(
              'min-h-10 rounded-xl border px-3 text-[0.8rem] font-medium transition-colors',
              active ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-1)]' : 'border-[var(--line)] text-[var(--text-2)] hover:bg-[var(--surface-2)]',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
