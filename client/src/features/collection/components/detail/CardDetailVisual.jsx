import { ArrowLeftRight, Maximize2 } from 'lucide-react';
import { money } from '../../../../shared/format/numbers.js';
import { Button } from '../../../../shared/ui/Button.jsx';
import { cx } from '../../../../shared/ui/cx.js';
import { CardVisual } from '../../../cards/components/CardVisual.jsx';

/** Le visuel en vraies couleurs, possédée ou non — ici on regarde la carte —, et ce qu'elle vaut. */
export function CardDetailVisual({ card, owned, onZoom, onCede }) {
  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={onZoom}
        title="Voir le visuel en grand"
        className={cx(
          'group relative block w-full overflow-hidden rounded-2xl border transition-all',
          'hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt-400/60',
          owned ? 'border-[var(--line)]' : 'border-dashed border-[var(--line-strong)]',
        )}
      >
        <CardVisual card={card} owned={owned} eager trueColor />
        <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-gradient-to-t from-ink-950/85 to-transparent px-2 pb-2 pt-6 text-[0.72rem] font-semibold text-white/90 opacity-0 transition-opacity group-hover:opacity-100">
          <Maximize2 className="size-3.5" /> Voir en grand
        </span>
      </button>

      <Button variant="secondary" size="sm" className="w-full" onClick={onZoom}>
        <Maximize2 className="size-4" /> Visuel plein écran
      </Button>

      {owned && (
        <Button variant="secondary" size="sm" className="w-full" onClick={onCede}>
          <ArrowLeftRight className="size-4" /> Céder cette carte
        </Button>
      )}

      <div className="tabular flex items-baseline justify-between text-[0.85rem]">
        <span className="text-muted">Valeur retenue</span>
        <span className="font-semibold">{money(card.priceEur)}</span>
      </div>
      {/* Le prix source reste visible : la valeur retenue en découle (+60 %). */}
      {card.basePriceEur !== null && card.basePriceEur !== undefined && (
        <div className="tabular flex items-baseline justify-between text-[0.78rem] text-faint">
          <span>Prix de référence</span>
          <span>{money(card.basePriceEur)} + 60 %</span>
        </div>
      )}
      {owned && card.quantity > 1 && (
        <div className="tabular flex items-baseline justify-between text-[0.85rem]">
          <span className="text-muted">Total possédé</span>
          <span className="font-semibold text-accent">{money((card.priceEur ?? 0) * card.quantity)}</span>
        </div>
      )}
    </div>
  );
}
