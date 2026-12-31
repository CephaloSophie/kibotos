import { cx } from '../../../../shared/ui/cx.js';
import { labelWindow } from '../../domain/binderThemes.js';
import { CoverBadge } from './CoverBadge.jsx';
import { CoverCode } from './CoverCode.jsx';
import { CoverFigures } from './CoverFigures.jsx';
import { CoverGauge } from './CoverGauge.jsx';
import { CoverValue } from './CoverValue.jsx';

/** Mise en page « bandeau » : le titre sur une bande qui traverse la couverture. */
export function BandCover(cover) {
  const { theme, compact, title, officialName, hasStats, show, share } = cover;

  return (
    <>
      <div className="flex items-start justify-between gap-1.5"><CoverCode {...cover} /><CoverBadge {...cover} /></div>
      <div
        className={cx('-mr-3.5 my-auto', compact ? '-ml-2.5 px-2.5 py-1.5' : '-ml-3.5 px-3.5 py-2.5')}
        style={{ background: labelWindow(theme), boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.14), inset 0 -1px 0 rgba(255,255,255,0.14)' }}
      >
        <p className={cx('line-clamp-2 font-display font-bold uppercase leading-tight tracking-[0.04em]', compact ? 'text-[0.72rem]' : 'text-[0.9rem]')}>
          {title}
        </p>
        {officialName && !compact && <p className="mt-0.5 truncate text-[0.68rem] font-medium">{officialName}</p>}
      </div>
      {hasStats && (show.has('pourcentage') || show.has('cartes')) && (
        <div>
          <CoverGauge theme={theme} share={share} />
          <div className="mt-1"><CoverFigures {...cover} /></div>
        </div>
      )}
      <CoverValue {...cover} />
    </>
  );
}
