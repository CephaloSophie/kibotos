import { cx } from '../../../shared/ui/cx.js';

export function Toggle({ active, onClick, icon: Icon, title, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cx(
        'inline-flex h-9 pointer-coarse:h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 text-[0.8rem] font-medium transition-colors sm:flex-none sm:px-3',
        active ? 'bg-[var(--surface-3)] text-[var(--text-1)]' : 'text-[var(--text-3)] hover:text-[var(--text-1)]',
      )}
    >
      <Icon className="size-3.5" />
      {children}
    </button>
  );
}
