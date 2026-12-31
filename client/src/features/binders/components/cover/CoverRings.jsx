import { cx } from '../../../../shared/ui/cx.js';

export function CoverRings({ theme, small }) {
  return (
    <span
      aria-hidden
      className={cx('absolute inset-y-0 left-0 flex flex-col items-center justify-evenly', small ? 'w-[18%]' : 'w-[13%]')}
      style={{ background: 'linear-gradient(90deg, rgba(0,0,0,0.34), rgba(0,0,0,0.12) 70%, rgba(255,255,255,0.08))' }}
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={cx('rounded-full', small ? 'size-1' : 'size-2')}
          style={{
            background: 'radial-gradient(circle at 35% 30%, #f4f4f4, #9aa0a6 55%, #4b4f55)',
            boxShadow: `0 0 0 1px ${theme.to}`,
          }}
        />
      ))}
    </span>
  );
}
