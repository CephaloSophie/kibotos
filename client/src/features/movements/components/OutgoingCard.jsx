import { money } from '../../../shared/format/numbers.js';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { CardVisual } from '../../cards/components/CardVisual.jsx';

export function OutgoingCard({ card }) {
  return (
    <div className="rounded-2xl border border-rose-400/25 bg-rose-500/5 p-3">
      <div className="mb-2 text-xs uppercase tracking-wide text-rose-300">Elle part</div>
      <div className="flex gap-3">
        <div className="w-20 shrink-0">
          <CardVisual card={card} trueColor />
        </div>
        <div className="min-w-0 text-sm">
          <div className="truncate font-semibold text-slate-100">{card.name}</div>
          <div className="text-slate-400">{card.number}</div>
          <div className="mt-1 text-amber-300">{money(card.priceEur)}</div>
          <Badge tone="neutral" className="mt-2">{card.quantity ?? 1} en collection</Badge>
        </div>
      </div>
    </div>
  );
}
