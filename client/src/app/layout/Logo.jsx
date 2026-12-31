import { cx } from '../../shared/ui/cx.js';

export function Logo({ small }) {
  return (
    <span className={cx(
      'grid shrink-0 place-items-center grad-volt font-display font-bold text-[var(--tpl-primary-fg,#070a14)]',
      small ? 'size-8 rounded-lg text-base' : 'size-9 rounded-xl text-lg',
    )}>
      K
    </span>
  );
}
