import { cx } from '../../../shared/ui/cx.js';

/** Numéro de la pochette dans la page — pour se repérer dans la planche. */
export function SlotMark({ slot, faint }) {
  return (
    <span
      className={cx(
        'tabular pointer-events-none absolute left-1 top-1 rounded-md px-1.5 py-[1px]',
        'text-[0.72rem] font-bold leading-[1.1]',
        faint ? 'bg-[var(--surface-1)]/70 text-[var(--text-3)]' : 'bg-ink-950/70 text-white/80',
      )}
    >
      {slot}
    </span>
  );
}
