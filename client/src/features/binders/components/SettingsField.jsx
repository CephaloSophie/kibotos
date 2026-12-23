import { cx } from '../../../shared/ui/cx.js';

/** Un réglage du classeur : son nom, puis ses choix. `toggles` les encadre ensemble. */
export function SettingsField({ label, toggles, className = 'min-w-0 flex-1 basis-full sm:flex-none sm:basis-auto', as: Tag = 'div', children, ...props }) {
  return (
    <Tag className={cx(className) || undefined} {...props}>
      <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">{label}</span>
      {toggles
        ? <div className="flex items-center gap-0.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-0.5">{children}</div>
        : children}
    </Tag>
  );
}
