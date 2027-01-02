import { cx } from './cx.js';

/** Pastille cliquable (filtres, tags, tri). */
export function Chip({ active, onClick, className, children, count: n, tone, title }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cx(
        'tpl-hit inline-flex pointer-coarse:min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.8rem] font-medium',
        'transition-all duration-200',
        active
          ? 'border-[var(--tpl-selected-border)] bg-[var(--tpl-selected-bg)] text-[var(--tpl-selected-fg)]'
          : 'border-[var(--line)] bg-[var(--surface-1)] text-[var(--text-2)] hover:border-[var(--line-strong)] hover:text-[var(--text-1)]',
        className,
      )}
    >
      {children}
      {n !== undefined && (
        <span className={cx(
          'tabular rounded-full px-1.5 py-px text-[0.75rem]',
          active ? 'bg-volt-400/20 text-accent' : 'bg-[var(--surface-3)] text-[var(--text-3)]',
          tone,
        )}>
          {n}
        </span>
      )}
    </button>
  );
}
