import { cx } from '../../../../shared/ui/cx.js';

export function CardInfo({ label, value, mono }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/60 px-3 py-2">
      <dt className="text-[0.75rem] uppercase tracking-wide text-faint">{label}</dt>
      <dd className={cx('mt-0.5 truncate font-medium', mono && 'tabular')} title={String(value)}>{value}</dd>
    </div>
  );
}
