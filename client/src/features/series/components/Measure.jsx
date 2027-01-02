import { cx } from '../../../shared/ui/cx.js';

export function Measure({ icon: Icon, label, value, detail, tone }) {
  const tones = {
    mint: 'text-mint', rose: 'text-rose', accent: 'text-accent', aqua: 'text-aqua',
  };
  return (
    <div className="flex min-w-[11rem] flex-1 flex-col bg-[var(--surface-1)] px-4 py-3 lg:min-w-0 lg:py-3.5">
      <div className="flex items-start gap-1.5 text-[0.75rem] uppercase leading-tight tracking-wide text-faint">
        <Icon className="size-3.5 shrink-0" /> <span>{label}</span>
      </div>
      <div className={cx('tabular mt-auto pt-1 font-display text-xl font-semibold leading-none', tones[tone])}>
        {value}
      </div>
      {detail && <div className="tabular mt-1 text-[0.72rem] text-muted">{detail}</div>}
    </div>
  );
}
