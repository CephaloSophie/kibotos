import { Maximize2 } from 'lucide-react';
import { money } from '../../../shared/format/numbers.js';
import { cx } from '../../../shared/ui/cx.js';
import { CardVisual } from '../../cards/components/CardVisual.jsx';
import { OwnedBadge } from '../../cards/components/OwnedBadge.jsx';
import { atLevel } from '../../cards/domain/atLevel.js';
import { missingPrintings } from '../../cards/domain/missingPrintings.js';
import { GhostPocket } from './GhostPocket.jsx';
import { SlotMark } from './SlotMark.jsx';

/** Une pochette : une carte garnie, une pochette vide, ou rien du tout. */
export function Pocket({
  card, ghost, level, highlighted, backImage, showEmpty, immersive, slot, onOpenCard, onZoom,
}) {
  /* En plein écran c'est la grille qui fixe la hauteur : la pochette la
     remplit au lieu d'imposer son propre rapport. */
  const fill = immersive ? 'h-full' : 'card-ratio';
  if (!card) {
    return (
      <div className={cx(fill, 'relative rounded-lg border border-dashed border-[var(--line)] bg-[var(--surface-2)]/40')}>
        {showEmpty ? <SlotMark slot={slot} faint /> : null}
      </div>
    );
  }

  const quantity = card.quantity ?? 0;
  const available = card.levelQty ?? atLevel(quantity, level);
  const owned = available > 0;
  const printings = missingPrintings(card);

  if (!owned && ghost) {
    return (
      <GhostPocket
        card={card}
        ghost={ghost}
        highlighted={highlighted}
        backImage={backImage}
        showEmpty={showEmpty}
        immersive={immersive}
        slot={slot}
        onOpenCard={onOpenCard}
      />
    );
  }

  return (
    <div
      className={cx(
        'group relative overflow-hidden rounded-lg border transition-all duration-200',
        owned
          ? 'pocket-glass border-[var(--line)] bg-[var(--surface-3)] hover:-translate-y-0.5 hover:shadow-lift'
          : 'border-dashed border-[var(--line-strong)] bg-[var(--surface-2)]/60',
        highlighted && 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface-1)]',
      )}
    >
      <button
        type="button"
        onClick={() => onOpenCard?.(card)}
        className="block w-full text-left"
        title={`${card.number} — ${card.name}${owned ? ` · ${quantity} ex.` : ' · manquante'}${printings ? ` · à trouver : ${printings}` : ''}`}
      >
        <CardVisual card={card} owned={owned} fit="contain" ratio={!immersive} />

        {showEmpty && !owned ? (
          <>
            <span className="pointer-events-none absolute inset-0 rounded-[inherit] bg-ink-950/55 ring-1 ring-inset ring-white/15" />
            <SlotMark slot={slot} />
          </>
        ) : null}

        <span className="absolute left-1 top-1">
          <OwnedBadge quantity={available} size="sm" />
        </span>

        {quantity > 1 && (
          <span className="tabular absolute right-1 top-1 rounded-full border border-volt-300/70 bg-volt-400 px-1.5 text-[0.66rem] font-bold text-ink-950">
            ×{quantity}
          </span>
        )}

        <span className="tabular absolute inset-x-0 bottom-0 truncate bg-ink-950/75 px-1.5 py-0.5 text-center text-[0.62rem] font-semibold text-white/85 backdrop-blur-sm">
          {card.number}
          {printings
            ? <span className="ml-1 text-volt-300">+ {printings}</span>
            : card.priceEur != null && <span className="ml-1 text-white/45">{money(card.priceEur)}</span>}
        </span>
      </button>

      {owned ? (
        <button
          type="button"
          onClick={() => onZoom?.(card)}
          title="Voir le visuel en grand"
          className="absolute right-1 bottom-6 grid size-6 place-items-center rounded-lg bg-ink-950/70 text-white/80 opacity-0 backdrop-blur-sm transition-opacity hover:text-white group-hover:opacity-100"
        >
          <Maximize2 className="size-3" />
        </button>
      ) : null}
    </div>
  );
}
