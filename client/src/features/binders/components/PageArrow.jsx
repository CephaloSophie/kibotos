import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cx } from '../../../shared/ui/cx.js';

/** Flèche flottante, à mi-hauteur du classeur. */
export function PageArrow({ side, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={side === 'left' ? 'Page précédente' : 'Page suivante'}
      title={side === 'left' ? 'Page précédente' : 'Page suivante'}
      className={cx(
        'absolute top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full',
        'border border-[var(--line-strong)] bg-[var(--surface-1)]/90 text-[var(--text-1)] shadow-lift backdrop-blur',
        'transition-all duration-200 hover:scale-110 hover:border-[var(--accent)] hover:text-accent',
        'disabled:pointer-events-none disabled:opacity-0',
        // Le débord de 20 px ne tient que dans la marge des grands écrans (≥ 24 px) ;
        // en dessous, la marge de page du modèle peut n'en faire que 16.
        side === 'left' ? '-left-2 lg:-left-5' : '-right-2 lg:-right-5',
      )}
    >
      {side === 'left' ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}
    </button>
  );
}
