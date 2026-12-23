import { cx } from './cx.js';

export function EmptyState({ icon: Icon, title, children, action, className }) {
  return (
    <div className={cx('flex flex-col items-center justify-center px-6 py-16 text-center anim-rise', className)}>
      {Icon && (
        <div className="mb-4 grid size-14 place-items-center rounded-2xl border border-[var(--line)] bg-[var(--surface-2)]">
          <Icon className="size-6 text-[var(--text-3)]" />
        </div>
      )}
      <h3 className="text-base font-semibold">{title}</h3>
      {children && <p className="mt-1.5 max-w-sm text-[0.85rem] text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
