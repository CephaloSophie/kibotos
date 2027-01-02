import { BadgeCheck } from 'lucide-react';
import { cx } from '../../../shared/ui/cx.js';
import { atLevel } from '../../cards/domain/atLevel.js';
import { inkOn } from '../domain/freeCover.js';
import { ArrangeSlot } from './arrange/ArrangeSlot.jsx';
import { Pocket } from './Pocket.jsx';

/** Des pages de la couleur du vrai classeur ; ce qui s'y écrit reste lisible. */
const pageStyle = (color) => (color
  ? { background: color, color: inkOn(color), '--text-1': inkOn(color), '--text-2': inkOn(color), '--text-3': inkOn(color) }
  : undefined);

/** Une planche de pochettes. */
export function BinderPage({
  page, label, cards, ghosts, cols, rows, level, pageColor, transparent, showEmpty, backImage, immersive, dense,
  status, markComplete, highlight, arrange, onOpenCard, onZoom,
}) {
  const complete = markComplete && status === 'complete';
  const filled = cards.filter((c) => c && (c.levelQty ?? atLevel(c.quantity ?? 0, level)) > 0).length;
  const firstPocket = (page - 1) * rows * cols;
  const known = cards.filter(Boolean).length;

  /*
   * En plein écran, la planche doit tenir dans la fenêtre sans qu'on ait à
   * faire défiler : elle garde le rapport exact d'une page de pochettes
   * (colonnes × 63 / rangées × 88) et se cale sur la dimension la plus
   * contraignante de la place libre.
   */
  const ratio = (cols * 63) / (rows * 88);
  const fitStyle = immersive ? { aspectRatio: ratio, width: `min(100cqw, ${ratio * 100}cqh)` } : null;

  return (
    <div style={pageStyle(pageColor)} className={cx(
      'min-w-0 flex-1 rounded-2xl bg-[var(--surface-1)]/95 p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] sm:p-3',
      immersive && 'flex min-h-0 flex-col',
      dense && '!rounded-lg !p-1',
      // Une page complète se reconnaît de loin : un liseré, en plus de la marque.
      complete && 'ring-1 ring-inset ring-mint-500/45',
    )}>
      <div className={cx('mb-2 flex shrink-0 items-center justify-between gap-2 px-0.5', dense && 'hidden')}>
        <span className="tabular inline-flex items-center gap-1.5 text-[0.78rem] font-semibold">
          Page {label ?? page}
          {complete && (
            <span
              className="inline-flex items-center gap-1 rounded-full border border-mint-500/45 bg-mint-500/12 px-1.5 py-px text-[0.75rem] font-semibold text-mint"
              title="Il n'y a plus rien à trouver sur cette page"
            >
              <BadgeCheck className="size-3.5" /> Complète
            </span>
          )}
        </span>
        <span className="tabular text-[0.72rem] text-muted">{known ? `${filled} / ${known} garnies` : 'Rien à ranger ici'}</span>
      </div>

      <div className={cx(immersive && 'grid min-h-0 flex-1 place-items-center')} style={immersive ? { containerType: 'size' } : undefined}>
        <div
          className={cx('grid gap-1.5 sm:gap-2', dense && '!gap-1')}
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, ...fitStyle }}
        >
          {cards.map((card, i) => {
            const pocket = (
            <Pocket
              key={card?.pocketKey ?? `vide-${page}-${i}`}
              card={card}
              ghost={transparent ? ghosts?.[i] ?? null : null}
              level={level}
              backImage={backImage}
              showEmpty={showEmpty}
              immersive={immersive}
              slot={i + 1}
              highlighted={!!card && highlight === card.index}
              onOpenCard={onOpenCard}
              onZoom={onZoom}
            />
            );
            return arrange
              ? <ArrangeSlot key={firstPocket + i} pocket={firstPocket + i} card={card} arrange={arrange}>{pocket}</ArrangeSlot>
              : pocket;
          })}
        </div>
      </div>
    </div>
  );
}
