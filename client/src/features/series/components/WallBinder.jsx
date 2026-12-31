import { memo } from 'react';
import { Check, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cx } from '../../../shared/ui/cx.js';
import { coverStyle } from '../../binders/domain/coverStyle.js';
import { coverOf } from '../../binders/domain/covers.js';

/** Un classeur du mur : sa couverture en petit, son titre, où il en est. En mode choix, un toucher le coche. */
export const WallBinder = memo(function WallBinder({ entry, choosing, chosen, onChoose }) {
  const { series, level, title, starred, percent } = entry;
  const runs = series.runs ?? 1;
  const Tag = choosing ? 'button' : Link;
  const action = choosing
    ? { type: 'button', 'aria-pressed': chosen, onClick: () => onChoose([entry.id], !chosen) }
    : { to: `/series/${series._id}?vue=classeur${level > 1 ? `&level=${level}` : ''}` };
  return (
    <Tag
      {...action}
      title={title === series.name ? title : `${title} — ${series.name}`}
      style={coverStyle(coverOf(series, level).theme)}
      className={cx(
        'relative isolate flex aspect-[3/4] min-w-0 flex-col justify-between overflow-hidden rounded-md py-2 pl-3.5 pr-2 text-left shadow-md',
        'transition-[filter,translate] duration-150 hover:-translate-y-0.5',
        choosing && !chosen && 'brightness-75 saturate-50',
        chosen && 'outline-3 outline-offset-1 outline-[var(--accent)]',
      )}
    >
      <span aria-hidden className="absolute inset-y-0 left-0 -z-10 w-2 bg-gradient-to-r from-black/40 to-black/10" />
      <span className="line-clamp-4 break-words text-[0.78rem] font-semibold leading-tight">{title}</span>
      <span className="flex items-center justify-between gap-1 text-[0.74rem] font-semibold tabular-nums">
        {runs > 1 && `${level}/${runs} · `}{percent} %
        {starred && !chosen && <Heart className="size-3" fill="currentColor" />}
        {chosen && <span className="grid size-6 place-items-center rounded-full grad-volt text-[var(--tpl-primary-fg,#070a14)]"><Check className="size-4" /></span>}
      </span>
      <span aria-hidden className="absolute bottom-0 left-2 h-1 bg-current" style={{ width: `calc(${percent}% - 0.5rem)` }} />
    </Tag>
  );
});
