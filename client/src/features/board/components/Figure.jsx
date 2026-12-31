import { cx } from '../../../shared/ui/cx.js';

export const Title = ({ icon: Icon, children }) => (
  <h3 className="flex items-center gap-2 text-[0.82rem] font-semibold uppercase tracking-wide text-muted">
    <Icon className="size-4" /> {children}
  </h3>
);

export function Figure({ label, value, hint, icon: Icon, tone }) {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[0.74rem] uppercase tracking-wide text-faint">{label}</span>
        {Icon ? <Icon className={cx('size-4', tone === 'volt' ? 'text-accent' : 'text-faint')} /> : null}
      </div>
      <div className={cx('tabular mt-1.5 font-display text-2xl font-bold leading-none',
        tone === 'volt' && 'text-accent')}>
        {value}
      </div>
      {hint ? <div className="mt-1 text-[0.74rem] text-faint">{hint}</div> : null}
    </div>
  );
}
