import { cx } from './cx.js';

export function Switch({ checked, onChange, label, id }) {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cx(
        'tpl-hit inline-flex items-center gap-2.5 rounded-full p-0.5 transition-colors duration-200',
        'border', checked ? 'border-volt-400/50 bg-volt-400/20' : 'border-[var(--line)] bg-[var(--surface-2)]',
        'h-7 w-12 relative shrink-0',
      )}
      title={label}
    >
      <span
        className={cx(
          'absolute top-0.5 size-5 rounded-full transition-all duration-300',
          checked ? 'left-[1.55rem] grad-volt' : 'left-0.5 bg-[var(--text-3)]',
        )}
      />
    </button>
  );
}
