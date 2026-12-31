import { cx } from './cx.js';

export function Field({ label, hint, error, className, children, id }) {
  return (
    <label htmlFor={id} className={cx('block', className)}>
      {label && (
        <span className="mb-1.5 block text-[0.78rem] font-medium text-[var(--text-2)]">{label}</span>
      )}
      {children}
      {error ? (
        <span className="mt-1.5 block text-[0.75rem] text-rose">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-[0.75rem] text-faint">{hint}</span>
      ) : null}
    </label>
  );
}
