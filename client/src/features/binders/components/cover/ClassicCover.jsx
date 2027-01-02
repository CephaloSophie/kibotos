import { cx } from '../../../../shared/ui/cx.js';
import { labelWindow } from '../../domain/binderThemes.js';
import { CoverBadge } from './CoverBadge.jsx';
import { CoverCode } from './CoverCode.jsx';
import { CoverFigures } from './CoverFigures.jsx';
import { CoverGauge } from './CoverGauge.jsx';
import { CoverValue } from './CoverValue.jsx';

/** « Anniversaire » dépassait de la fenêtre d'étiquette : un mot aussi long s'écrit un peu plus petit. */
const titleSize = (title, compact) => {
  if (compact) return 'text-[0.78rem]';
  return title.split(/\s+/).some((word) => word.length > 11) ? 'text-[0.84rem]' : 'text-[0.95rem]';
};

/** Mise en page « classique » : l'étiquette glissée dans la fenêtre de la couverture. */
export function ClassicCover(cover) {
  const { theme, compact, title, officialName, hasStats, show, share } = cover;

  return (
    <>
      <div className="flex items-start justify-between gap-1.5"><CoverCode {...cover} /><CoverBadge {...cover} /></div>
      {/* L'étiquette glissée dans la fenêtre de la couverture. */}
      <div
        className={cx('mt-auto rounded-lg', compact ? 'px-2 py-1.5' : 'px-2.5 py-2')}
        style={{ background: labelWindow(theme), boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.14)' }}
      >
        <p className={cx('line-clamp-2 font-display font-semibold leading-tight', titleSize(title, compact))}>
          {title}
        </p>
        {officialName && !compact && <p className="mt-0.5 truncate text-[0.72rem]">{officialName}</p>}
      </div>
      {hasStats && (show.has('pourcentage') || show.has('cartes')) && (
        <div className="mt-2.5">
          <CoverGauge theme={theme} share={share} />
          <div className="mt-1"><CoverFigures {...cover} /></div>
        </div>
      )}
      {cover.value && <div className="mt-1"><CoverValue {...cover} /></div>}
    </>
  );
}
