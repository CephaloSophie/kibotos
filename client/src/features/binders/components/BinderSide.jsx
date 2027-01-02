import { cx } from '../../../shared/ui/cx.js';
import { BinderCover } from './BinderCover.jsx';
import { BinderPage } from './BinderPage.jsx';

const keyOf = (slot) => slot.cover ?? `page-${slot.page}`;

/** Ce qu'une pochette montre : une page, ou le carton de la couverture. */
function Face({ slot, data, series, level, layout, immersive, dense, arrange, onOpenCard, onZoom }) {
  if (slot.cover) return <BinderCover series={series} side={slot.cover} level={level} />;
  return (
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
  );
}

/**
 * Un côté du classeur. Le temps qu'une feuille tourne, la page qui part reste
 * là : c'est elle qui se lève, ou sur elle que la feuille retombe. Chaque page
 * garde son élément, donc ses images : rien ne clignote.
 */
export function BinderSide({ slot, data, turn, onTurned, immersive, ...face }) {
  const { from, arriving, leaving } = turn ?? {};
  const shown = { immersive, ...face };
  // La fin d'une animation de pochette remonte jusqu'ici : seule compte celle d'une page.
  const onAnimationEnd = (e) => { if (e.target.parentElement === e.currentTarget) onTurned(); };
  return (
    <div className={cx('relative flex min-w-0 flex-1 items-stretch', immersive && 'min-h-0')} onAnimationEnd={turn ? onAnimationEnd : undefined}>
      {from && (
        <div key={keyOf(from.slot)} className={cx('pointer-events-none absolute inset-0 flex', leaving)} aria-hidden="true" inert="">
          <Face slot={from.slot} data={from.data} {...shown} arrange={null} />
        </div>
      )}
      <div key={keyOf(slot)} className={cx('flex min-w-0 flex-1 items-stretch', immersive && 'min-h-0', arriving)}>
        <Face slot={slot} data={data} {...shown} />
      </div>
    </div>
  );
}
