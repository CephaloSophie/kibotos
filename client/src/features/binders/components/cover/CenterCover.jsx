import { count } from '../../../../shared/format/numbers.js';
import { cx } from '../../../../shared/ui/cx.js';
import { CoverBadge } from './CoverBadge.jsx';
import { CoverCode } from './CoverCode.jsx';
import { CoverRing } from './CoverRing.jsx';
import { CoverValue } from './CoverValue.jsx';

/** Mise en page « centrée » : la progression en anneau, le titre dessous. */
export function CenterCover(cover) {
  const { theme, compact, title, officialName, hasStats, show, share, done, owned, total } = cover;

  return (
    <>
      <div className="flex items-start justify-between gap-1.5"><CoverCode {...cover} /><CoverBadge {...cover} /></div>
      <div className="my-auto">
        {hasStats && show.has('pourcentage') ? (
          <CoverRing theme={theme} share={share}>
            <span className={cx('tabular font-display font-bold leading-none', compact ? 'text-[0.9rem]' : 'text-[1.25rem]')}>
              {done ? '100' : Math.floor(share * 100)}<span className="text-[0.6em]"> %</span>
            </span>
          </CoverRing>
        ) : null}
        <p className={cx('mt-1.5 line-clamp-2 text-center font-display font-semibold leading-tight', compact ? 'text-[0.72rem]' : 'text-[0.9rem]')}>
          {title}
        </p>
        {officialName && !compact && <p className="mt-0.5 truncate text-center text-[0.66rem]">{officialName}</p>}
      </div>
      <div className="space-y-0.5 text-center">
        {hasStats && show.has('cartes') && <p className="tabular text-[0.66rem] font-semibold">{count(owned)} / {count(total)} cartes</p>}
        <CoverValue {...cover} />
      </div>
    </>
  );
}
