import { cx } from '../../../shared/ui/cx.js';
import { levelName } from '../../series/domain/levels.js';
import { coverStyle } from '../domain/coverStyle.js';
import { coverOf } from '../domain/covers.js';

/**
 * Carton de couverture : il tient la place laissée libre en double page, à la
 * couverture choisie pour le classeur de ce niveau.
 */
export function BinderCover({ series, side, level }) {
  const cover = coverOf(series, level);
  const { theme } = cover;
  return (
    <div
      className={cx(
        'relative grid flex-1 place-items-center overflow-hidden rounded-2xl border border-white/10 p-6 text-center',
        side === 'left' ? 'lg:rounded-r-md' : 'lg:rounded-l-md',
      )}
      style={coverStyle(theme)}
    >
      <div className="relative space-y-1.5">
        <p className="tabular text-[0.72rem] font-bold uppercase tracking-[0.1em]" style={{ color: theme.accent }}>
          {series?.setNumber}
        </p>
        <p className="font-display text-[1.05rem] font-semibold">{cover.title}</p>
        {cover.title !== series?.name && <p className="text-[0.78rem]">{series?.name}</p>}
        <p className="pt-1 text-[0.74rem] font-medium" style={{ color: theme.accent }}>
          {side === 'left' ? 'Couverture' : 'Dos du classeur'}
          {level > 1 ? ` · ${levelName(level)}` : ''}
        </p>
      </div>
    </div>
  );
}
