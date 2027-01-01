import { Link } from 'react-router-dom';
import { money } from '../../../shared/format/numbers.js';
import { cx } from '../../../shared/ui/cx.js';
import { imageUrl } from '../../cards/domain/imageUrl.js';

/** Une carte du carnet : ce qu'il en manque ou ce qui peut partir, et où elle se range. */
export function TradeRow({ card, tab, showSeries }) {
  const amount = tab.amount(card);
  const details = [card.number, ...(showSeries ? [card.series.title] : []), ...tab.printings(card)].join(' · ');
  return (
    <Link
      to={`/series/${card.series.id}?q=${encodeURIComponent(card.number)}`}
      className="flex min-h-16 items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-2 pr-3 hover:border-[var(--line-strong)]"
    >
      <img src={imageUrl(card)} alt="" loading="lazy" className={cx('h-14 w-10 shrink-0 rounded-sm object-contain', !card.qty && 'opacity-50 grayscale')} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{card.name}</span>
        <span className="block truncate text-xs text-muted">{details}</span>
        {card.place && <span className="block truncate text-xs text-muted">{card.place}</span>}
      </span>
      <span className="shrink-0 text-right tabular-nums">
        <span className="block text-base font-bold">{amount ? `×${amount}` : 'manque'}</span>
        <span className="block text-xs text-muted">{money(card.price)}</span>
      </span>
    </Link>
  );
}
