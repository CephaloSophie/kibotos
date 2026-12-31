import { cx } from '../../../shared/ui/cx.js';
import { coverContent } from '../domain/coverContent.js';
import { coverStyle } from '../domain/coverStyle.js';
import { coverOf } from '../domain/covers.js';
import { BandCover } from './cover/BandCover.jsx';
import { CenterCover } from './cover/CenterCover.jsx';
import { ClassicCover } from './cover/ClassicCover.jsx';
import { CoverRings } from './cover/CoverRings.jsx';
import { SpineCover } from './cover/SpineCover.jsx';

const LAYOUTS = {
  classique: ClassicCover,
  bandeau: BandCover,
  tranche: SpineCover,
  centre: CenterCover,
};

/**
 * Couverture complète.
 * - `level` : le classeur n de la série (sa couleur, sa mise en page, son titre) ;
 * - `cover` : une couverture déjà résolue, pour l'aperçu d'un réglage en cours ;
 * - `theme` : force la seule couleur (aperçu d'une série en création) ;
 * - `stats` = { owned, total, runs, level, valueEur }, tout facultatif. Avec
 *   `stats.level`, la couverture dit « Classeur 2 sur 3 » ; sans, « ×3 ».
 */
export function BinderBook({ series, level = 1, cover: given, theme: forced, stats, className, compact = false }) {
  const resolved = given ?? coverOf(series, level);
  const theme = forced ?? resolved.theme;
  const Cover = LAYOUTS[resolved.layout] ?? ClassicCover;

  return (
    <div
      className={cx(
        'relative isolate flex aspect-[3/4] w-full flex-col overflow-hidden rounded-[0.9rem] text-left',
        'shadow-[0_1px_0_rgba(255,255,255,0.18)_inset,0_10px_24px_-12px_rgba(0,0,0,0.65)]',
        className,
      )}
      style={coverStyle(theme)}
    >
      <CoverRings theme={theme} />

      {/* Lumière sur la tranche droite : la couverture a de l'épaisseur. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-2"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.10))' }}
      />

      <div className={cx('relative ml-[13%] flex min-h-0 flex-1 flex-col', compact ? 'p-2.5' : 'p-3.5')}>
        <Cover theme={theme} compact={compact} {...coverContent(series, resolved, stats)} />
      </div>
    </div>
  );
}
