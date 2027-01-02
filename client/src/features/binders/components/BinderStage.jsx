import { Fragment } from 'react';
import { cx } from '../../../shared/ui/cx.js';
import { leafTurn } from '../domain/leafTurn.js';
import { BinderSide } from './BinderSide.jsx';
import { PageArrow } from './PageArrow.jsx';
import { Spine } from './Spine.jsx';

/** Ce que la fenêtre garde pour le reste : le retour, la barre, le nom des pages et les marges de la coque. */
const AROUND = 236;
/** La largeur qui fait tenir des pages entières, rangées comprises, dans la hauteur de la fenêtre. */
const fittedWidth = ({ rows, cols }, sides) => `max(26rem, calc((100dvh - ${AROUND}px) * ${((cols * 63) / (rows * 88)).toFixed(4)} * ${sides} + ${sides * 36 + 34}px))`;

/** Ce que la feuille qui tourne fait d'un côté ; rien si l'on vient d'un autre affichage. */
function sideOf(turn, index, double) {
  const slot = turn?.from.slots.length === (double ? 2 : 1) ? turn.from.slots[index] : null;
  return slot ? { ...leafTurn(turn.direction, index, double), from: { slot, data: turn.from } } : null;
}

/**
 * Le classeur ouvert : une ou deux planches, la reliure entre elles, les flèches
 * sur les côtés. `fitted` : la page entière tient dans la fenêtre, sans défiler.
 * `dense` (téléphone couché) laisse toute la hauteur aux cartes.
 */
export function BinderStage({
  series, level, layout, pages, immersive, fitted, dense, swipe, arrange, onOpenCard, onZoom,
}) {
  const { data, nav, turn } = pages;
  const double = data.slots.length > 1;

  return (
    <div
      className={cx('relative', immersive && 'flex min-h-0 flex-1', fitted && 'mx-auto w-full')}
      style={fitted ? { maxWidth: fittedWidth(layout, data.slots.length) } : undefined}
      {...swipe}
    >
      <div
        className={cx(
          'rounded-[var(--tpl-binder-radius)] border border-[var(--line-strong)] p-2.5 shadow-[var(--shadow-card)] sm:p-4',
          // `background` et non `bg-` : la coque du modèle est un dégradé.
          '[background:var(--tpl-binder-shell)]',
          'transition-opacity', pages.isWaiting && 'opacity-70 delay-150',
          immersive && 'flex min-h-0 w-full flex-1 flex-col',
          dense && '!rounded-xl !p-1',
        )}
      >
        <div className={cx(
          'flex',
          double ? 'flex-row items-stretch gap-0' : 'flex-col gap-2.5',
          immersive && 'min-h-0 flex-1 justify-center',
        )}>
          {data.slots.map((slot, i) => (
            /* La reliure est posée ENTRE les deux planches, pas dans l'une
               d'elles : sinon la page de droite perd sa largeur et les deux
               côtés du classeur n'ont plus le même format. */
            <Fragment key={double ? i : 'seule'}>
              {i > 0 && double && (
                <Spine
                  rows={layout.rows}
                  rings={layout.binding !== 'sewn'}
                  slim={dense}
                  onPrev={nav?.prev ? pages.previous : null}
                  onNext={nav?.next ? pages.next : null}
                />
              )}
              <BinderSide
                slot={slot} data={data} series={series} level={level} layout={layout}
                turn={sideOf(turn, i, double)} onTurned={pages.endTurn}
                immersive={immersive} dense={dense} arrange={arrange} onOpenCard={onOpenCard} onZoom={onZoom}
              />
            </Fragment>
          ))}
        </div>
      </div>

      {/* Feuilleter : les deux flèches restent à portée, au milieu du classeur. */}
      <PageArrow side="left" disabled={!nav?.prev} onClick={pages.previous} />
      <PageArrow side="right" disabled={!nav?.next} onClick={pages.next} />
    </div>
  );
}
