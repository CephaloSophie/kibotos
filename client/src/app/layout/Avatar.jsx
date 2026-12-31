import { cx } from '../../shared/ui/cx.js';

/** Initiale du compte, dans une pastille. */
export function Avatar({ user, small }) {
  return (
    <span className={cx(
      'grid shrink-0 place-items-center rounded-full bg-[var(--surface-3)] font-semibold text-[var(--text-1)]',
      small ? 'size-7 text-[0.75rem]' : 'size-8 text-[0.8rem]',
    )}>
      {(user?.displayName ?? user?.username ?? '?').slice(0, 1).toUpperCase()}
    </span>
  );
}
