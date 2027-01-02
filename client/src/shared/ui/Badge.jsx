import { cx } from './cx.js';

export function Badge({ tone = 'neutral', className, children, title }) {
  const tones = {
    neutral: 'bg-[var(--surface-3)] text-[var(--text-2)] border-[var(--line)]',
    volt: 'bg-volt-400/14 text-accent border-volt-400/30',
    aqua: 'bg-aqua-500/14 text-aqua border-aqua-500/30',
    mint: 'bg-mint-500/14 text-mint border-mint-500/30',
    rose: 'bg-rose-500/14 text-rose border-rose-500/30',
    violet: 'bg-violet-500/14 text-violet border-violet-500/30',
  };
  return (
    <span
      title={title}
      className={cx(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.75rem] font-medium leading-tight',
        tones[tone] ?? tones.neutral, className,
      )}
    >
      {children}
    </span>
  );
}
