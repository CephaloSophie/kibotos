import { count } from '../../../../shared/format/numbers.js';
import { cx } from '../../../../shared/ui/cx.js';
import { labelWindow } from '../../domain/binderThemes.js';
import { CoverBadge } from './CoverBadge.jsx';
import { CoverCode } from './CoverCode.jsx';
import { CoverGauge } from './CoverGauge.jsx';
import { CoverValue } from './CoverValue.jsx';

/** Mise en page « tranche » : le titre debout, comme sur le dos d'un vrai classeur. */
export function SpineCover(cover) {
  const { theme, compact, title, hasStats, show, share, done, owned, total } = cover;

  return (
    <div className="flex min-h-0 flex-1 gap-2">
      <div className="flex min-w-0 flex-1 flex-col">
        <CoverCode {...cover} />
        {cover.badge && <div className="mt-1"><CoverBadge {...cover} /></div>}
        <div className="mt-auto space-y-1">
          {hasStats && show.has('pourcentage') && (
            <p className={cx('tabular font-display font-bold leading-none', compact ? 'text-[1rem]' : 'text-[1.4rem]')}>
              {done ? '100 %' : `${Math.floor(share * 100)} %`}
            </p>
          )}
          {hasStats && show.has('cartes') && <p className="tabular text-[0.75rem] font-semibold">{count(owned)} / {count(total)}</p>}
          <CoverValue {...cover} />
          {hasStats && <CoverGauge theme={theme} share={share} />}
        </div>
      </div>
      {/* Le titre debout, comme sur le dos d'un vrai classeur. */}
      <div
        className={cx('flex shrink-0 items-center justify-center rounded-md', compact ? 'w-6 px-0.5' : 'w-9 px-1')}
        style={{ background: labelWindow(theme), boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.14)' }}
      >
        <p
          className={cx('line-clamp-2 max-h-full rotate-180 font-display font-bold leading-tight [writing-mode:vertical-rl]', compact ? 'text-[0.75rem]' : 'text-[0.86rem]')}
        >
          {title}
        </p>
      </div>
    </div>
  );
}
