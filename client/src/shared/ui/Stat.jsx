import { cx } from './cx.js';

/** Statistique compacte réutilisée dans les en-têtes et le tableau de bord. */
export function Stat({ label, value, sub, icon: Icon, tone = 'neutral', className }) {
  const tones = {
    neutral: 'text-[var(--text-1)]',
    volt: 'text-accent',
    aqua: 'text-aqua',
    mint: 'text-mint',
    rose: 'text-rose',
  };
  return (
    <div className={cx('surface rounded-2xl p-4', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.72rem] font-medium uppercase tracking-wide text-faint">{label}</span>
        {Icon && <Icon className="size-4 shrink-0 text-[var(--text-3)]" />}
      </div>
      <div className={cx('tabular mt-2 font-display text-2xl font-semibold leading-none', tones[tone])}>
        {value}
      </div>
      {sub && <div className="mt-1.5 text-[0.76rem] text-muted">{sub}</div>}
    </div>
  );
}
