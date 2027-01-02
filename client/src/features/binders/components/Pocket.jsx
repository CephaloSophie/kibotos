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
  if (!card && ghost) {
    return <GhostPocket ghost={ghost} backImage={backImage} showEmpty={showEmpty} immersive={immersive} slot={slot} />;
  }
  if (!card) {
    return (
      <div className={cx(fill, 'relative rounded-lg border border-dashed border-[var(--line)] bg-[var(--surface-2)]/40')}>
        {showEmpty ? <SlotMark slot={slot} faint /> : null}
      </div>
    );
  }

  // Une reverse qui a sa pochette n'y compte que ses exemplaires à elle.
  const quantity = card.printing ? card.levelQty : card.quantity ?? 0;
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
        'group @container relative overflow-hidden rounded-lg border transition-all duration-200',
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
        title={`${card.number} — ${card.name}${card.printing ? ` · ${card.printing}` : ''}${owned ? ` · ${quantity} ex.` : ' · manquante'}${printings ? ` · à trouver : ${printings}` : ''}`}
      >
        <CardVisual card={card} owned={owned} fit="contain" ratio={!immersive} />

        {showEmpty && !owned ? (
          <>
            <span className="pointer-events-none absolute inset-0 rounded-[inherit] bg-ink-950/55 ring-1 ring-inset ring-white/15" />
            <SlotMark slot={slot} />
          </>
        ) : null}

        {/* Dans une petite pochette (6 × 6, téléphone couché), la carte passe avant ses étiquettes. */}
        <span className={cx('absolute left-1 top-1 origin-top-left @max-[5.5rem]:scale-[0.72]', quantity > 1 && '@max-[5.5rem]:hidden')}>
          <OwnedBadge quantity={available} size="sm" />
        </span>

        {quantity > 1 && (
          <span className="tabular absolute right-1 top-1 rounded-full border border-volt-300/70 bg-volt-400 px-1.5 text-[0.72rem] font-bold text-ink-950 @max-[5.5rem]:right-0.5 @max-[5.5rem]:top-0.5 @max-[5.5rem]:px-1">
            ×{quantity}
          </span>
        )}

        <span className="tabular absolute inset-x-0 bottom-0 truncate bg-ink-950/75 px-1.5 py-0.5 text-center text-[0.72rem] font-semibold text-white/85 @max-[5.5rem]:hidden">
          {card.number}
          {card.printing && <span className="ml-1 text-aqua-300">{card.printing}</span>}
          {printings
            ? <span className="ml-1 text-volt-300">+ {printings}</span>
            // Une valeur coupée ne dit rien : elle attend une pochette assez large.
            : !card.printing && card.priceEur != null && <span className="ml-1 text-white/65 @max-[8rem]:hidden">{money(card.priceEur)}</span>}
        </span>
      </button>

      {owned ? (
        <button
          type="button"
          onClick={() => onZoom?.(card)}
          title="Voir le visuel en grand"
          className="absolute right-1 bottom-7 grid size-8 pointer-coarse:hidden place-items-center rounded-lg bg-ink-950/70 text-white/80 opacity-0 backdrop-blur-sm transition-opacity hover:text-white group-hover:opacity-100"
        >
          <Maximize2 className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}
