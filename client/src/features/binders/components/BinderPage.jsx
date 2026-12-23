import { BadgeCheck } from 'lucide-react';
import { cx } from '../../../shared/ui/cx.js';
import { atLevel } from '../../cards/domain/atLevel.js';
import { Pocket } from './Pocket.jsx';

/** Une planche de pochettes. */
export function BinderPage({
  page, cards, ghosts, cols, rows, level, transparent, showEmpty, backImage, immersive,
  status, markComplete, highlight, onOpenCard, onZoom,
}) {
  const complete = markComplete && status === 'complete';
  const filled = cards.filter((c) => c && atLevel(c.quantity ?? 0, level) > 0).length;
  const known = cards.filter(Boolean).length;

  /*
   * En plein écran, la planche doit tenir dans la fenêtre sans qu'on ait à
   * faire défiler : on donne à la grille le rapport exact d'une page de
   * pochettes (colonnes × 63 / rangées × 88) et on la laisse se caler sur la
   * dimension la plus contraignante.
   */
  const fitStyle = immersive
    ? { aspectRatio: `${cols * 63} / ${rows * 88}`, maxHeight: '100%', maxWidth: '100%' }
    : null;

  return (
    <div className={cx(
      'min-w-0 flex-1 rounded-2xl bg-[var(--surface-1)]/95 p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] sm:p-3',
      immersive && 'flex min-h-0 flex-col',
      // Une page complète se reconnaît de loin : un liseré, en plus de la marque.
      complete && 'ring-1 ring-inset ring-mint-500/45',
    )}>
      <div className="mb-2 flex shrink-0 items-center justify-between gap-2 px-0.5">
        <span className="tabular inline-flex items-center gap-1.5 text-[0.78rem] font-semibold">
          Page {page}
          {complete && (
            <span
              className="inline-flex items-center gap-1 rounded-full border border-mint-500/45 bg-mint-500/12 px-1.5 py-px text-[0.66rem] font-semibold text-mint"
              title="Toutes les pochettes de cette page sont garnies"
            >
              <BadgeCheck className="size-3.5" /> Complète
            </span>
          )}
        </span>
        <span className="tabular text-[0.72rem] text-muted">{filled} / {known} garnies</span>
      </div>

      <div
        className={cx('grid gap-1.5 sm:gap-2', immersive && 'm-auto min-h-0')}
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, ...fitStyle }}
      >
        {cards.map((card, i) => (
          <Pocket
            key={card?._id ?? `vide-${page}-${i}`}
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
        ))}
      </div>
    </div>
  );
}
