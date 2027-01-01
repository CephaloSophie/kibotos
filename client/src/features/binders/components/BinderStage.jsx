import { Fragment } from 'react';
import { cx } from '../../../shared/ui/cx.js';
import { leafClass } from '../domain/leafClass.js';
import { BinderCover } from './BinderCover.jsx';
import { BinderPage } from './BinderPage.jsx';
import { PageArrow } from './PageArrow.jsx';
import { Spine } from './Spine.jsx';

/**
 * Le classeur ouvert : une ou deux planches, la reliure entre elles, les flèches
 * sur les côtés. `dense` (téléphone couché) laisse toute la hauteur aux cartes.
 */
export function BinderStage({
  series, level, layout, spread, pages, immersive, dense, swipe, arrange, onOpenCard, onZoom,
}) {
  const { data, nav, turn } = pages;
  const double = data.slots.length > 1;

  return (
    <div className={cx('relative', immersive && 'flex min-h-0 flex-1')} {...swipe}>
      <div
        className={cx(
          'rounded-[var(--tpl-binder-radius)] border border-[var(--line-strong)] p-2.5 shadow-[var(--shadow-card)] sm:p-4',
          // `background` et non `bg-` : la coque du modèle est un dégradé.
          '[background:var(--tpl-binder-shell)]',
          pages.isFetching && 'opacity-70 transition-opacity',
          immersive && 'flex min-h-0 w-full flex-1 flex-col',
          dense && '!rounded-xl !p-1',
        )}
      >
        <div
          key={`${data.page}-${spread}-${layout.transparent}`}
          className={cx(
            'tpl-binder-stage flex',
            double ? 'flex-row items-stretch gap-0' : 'flex-col gap-2.5',
            immersive && 'min-h-0 flex-1 justify-center',
          )}
          onAnimationEnd={pages.endTurn}
        >
          {data.slots.map((slot, i) => (
            /* La reliure est posée ENTRE les deux planches, pas dans l'une
               d'elles : sinon la page de droite perd sa largeur et les deux
               côtés du classeur n'ont plus le même format. */
            <Fragment key={slot.cover ?? `page-${slot.page}`}>
              {i > 0 && double && (
                <Spine
                  rows={layout.rows}
                  rings={layout.binding !== 'sewn'}
                  slim={dense}
                  onPrev={nav?.prev ? pages.previous : null}
                  onNext={nav?.next ? pages.next : null}
                />
              )}

              <div className={cx(
                'relative flex min-w-0 flex-1 items-stretch',
                immersive && 'min-h-0',
                leafClass(turn, i, double),
              )}>
                {slot.cover ? (
                  <BinderCover series={series} side={slot.cover} level={level} />
                ) : (
                  <BinderPage
                    page={slot.page}
                    label={data.volumes > 1 ? ((slot.page - 1) % data.volumePages) + 1 : null}
                    cards={slot.cards}
                    ghosts={slot.ghosts}
                    cols={layout.cols}
                    rows={layout.rows}
                    level={level}
                    pageColor={layout.pageColor}
                    arrange={arrange}
                    immersive={immersive}
                    dense={dense}
                    status={data.pageMap?.[slot.page - 1]?.status}
                    markComplete={!!layout.markComplete}
                    transparent={layout.transparent}
                    showEmpty={layout.showEmpty}
                    backImage={data.series?.backImage ?? null}
                    highlight={data.found?.page === slot.page ? data.found.index : null}
                    onOpenCard={onOpenCard}
                    onZoom={onZoom}
                  />
                )}
              </div>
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
