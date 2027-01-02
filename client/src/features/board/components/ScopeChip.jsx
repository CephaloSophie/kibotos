import { cx } from '../../../shared/ui/cx.js';

export function ScopeChip({ active, onClick, icon: Icon, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'inline-flex pointer-coarse:min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.8rem] transition-colors',
        active
          ? 'border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--text-1)]'
          : 'border-[var(--line)] text-muted hover:border-[var(--line-strong)]',
      )}
    >
      <Icon className="size-3.5" />
      <span className="max-w-[12rem] truncate">{children}</span>
    </button>
  );
}
