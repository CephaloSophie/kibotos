import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cx } from '../../../shared/ui/cx.js';

/**
 * Reliure centrale : les anneaux, et les deux boutons de page au milieu.
 *
 * C'est là qu'on met les doigts sur un vrai classeur : les flèches sont donc
 * au centre, entre les deux planches, anneaux au-dessus et au-dessous (sauf
 * quand le vrai classeur a ses pages cousues).
 */
export function Spine({ rows, rings = true, slim, onPrev, onNext }) {
  const half = Math.max(1, Math.round(Math.max(2, rows) / 2));

  return (
    <div className={cx('relative flex shrink-0 flex-col items-center justify-center gap-3', slim ? 'w-6' : 'w-12 lg:w-16')}>
      {/* Pli du classeur : une ombre qui creuse, et l'axe des anneaux. */}
      <span
        className="pointer-events-none absolute inset-y-0 left-1/2 w-10 -translate-x-1/2"
        style={{
          background: 'linear-gradient(90deg, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0.05) 38%, rgba(255,255,255,0.05) 50%, rgba(0,0,0,0.05) 62%, rgba(0,0,0,0.32) 100%)',
        }}
      />
      <span className="pointer-events-none absolute inset-y-3 left-1/2 w-px -translate-x-1/2 bg-white/10" />

      {rings && <Rings n={half} />}

      <div className={cx('relative flex flex-col items-center gap-1.5', slim && 'hidden')}>
        <SpineButton onClick={onPrev} label="Page précédente"><ChevronLeft className="size-4" /></SpineButton>
        <SpineButton onClick={onNext} label="Page suivante"><ChevronRight className="size-4" /></SpineButton>
      </div>

      {rings && <Rings n={half} />}
    </div>
  );
}

const Rings = ({ n }) => (
  <div className="relative flex flex-col items-center gap-3">
    {Array.from({ length: n }).map((_, r) => (
      <span
        key={r}
        className="size-3 rounded-full border border-white/30 bg-[linear-gradient(140deg,rgba(255,255,255,0.45),rgba(255,255,255,0.04))] shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]"
      />
    ))}
  </div>
);

const SpineButton = ({ onClick, label, children }) => (
  <button
    type="button"
    onClick={onClick ?? undefined}
    disabled={!onClick}
    title={label}
    aria-label={label}
    className={cx(
      'relative grid size-10 shrink-0 place-items-center rounded-full border border-white/20',
      'bg-[linear-gradient(145deg,rgba(255,255,255,0.16),rgba(255,255,255,0.04))] text-white/85 backdrop-blur-sm',
      'transition-all duration-200 hover:scale-110 hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-ink-950',
      'focus-visible:scale-110 disabled:pointer-events-none disabled:opacity-25',
    )}
  >
    {children}
  </button>
);
