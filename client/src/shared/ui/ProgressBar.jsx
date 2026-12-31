import { cx } from './cx.js';

export function ProgressBar({ value = 0, className, tone = 'volt' }) {
  const tones = {
    volt: 'grad-volt',
    aqua: 'bg-gradient-to-r from-aqua-400 to-aqua-600',
    mint: 'bg-gradient-to-r from-mint-400 to-mint-500',
  };
  return (
    <div className={cx('h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-3)]', className)}>
      <div
        className={cx('h-full rounded-full transition-all duration-700', tones[tone])}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}
