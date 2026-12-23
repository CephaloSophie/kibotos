import { cx } from '../../../../shared/ui/cx.js';

export function CoverGauge({ theme, share, className }) {
  return (
    <div className={cx('h-1.5 overflow-hidden rounded-full', className)} style={{ background: theme.light ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.28)' }}>
      <div className="h-full rounded-full" style={{ width: `${share * 100}%`, background: theme.accent }} />
    </div>
  );
}
