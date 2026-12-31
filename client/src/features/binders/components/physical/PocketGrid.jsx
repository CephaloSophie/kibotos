import { Stepper } from '../../../../shared/ui/Stepper.jsx';
import { BINDER_FORMATS } from '../../domain/binderLayout.js';
import { cx } from '../../../../shared/ui/cx.js';

/** Les pochettes d'une page, dessinées : on reconnaît la sienne d'un coup d'œil. */
export function PocketGrid({ layout, onChange }) {
  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Pochettes par page" className="flex flex-wrap gap-2">
        {BINDER_FORMATS.map((f) => {
          const active = f.rows === layout.rows && f.cols === layout.cols;
          return (
            <button
              key={f.label}
              type="button"
              role="radio"
              aria-checked={active}
              title={f.hint}
              onClick={() => onChange({ rows: f.rows, cols: f.cols })}
              className={cx('flex w-16 flex-col items-center gap-1.5 rounded-xl border p-2 text-[0.74rem]',
                active ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold' : 'border-[var(--line)] text-[var(--text-2)] hover:bg-[var(--surface-2)]')}
            >
              <span className="grid h-10 gap-[2px]" style={{ gridTemplateColumns: `repeat(${f.cols}, 1fr)`, aspectRatio: `${f.cols * 63} / ${f.rows * 88}` }} aria-hidden>
                {Array.from({ length: f.rows * f.cols }, (_, i) => <i key={i} className="rounded-[2px] bg-current opacity-60" />)}
              </span>
              {f.label}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.8rem] text-[var(--text-2)]">
        <span className="flex items-center gap-2">Rangées <Stepper label="Rangées" value={layout.rows} min={1} max={6} onChange={(rows) => onChange({ rows })} /></span>
        <span className="flex items-center gap-2">Colonnes <Stepper label="Colonnes" value={layout.cols} min={1} max={6} onChange={(cols) => onChange({ cols })} /></span>
      </div>
    </div>
  );
}
