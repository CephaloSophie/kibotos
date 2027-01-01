import { useState } from 'react';
import { useMediaQuery } from '../../../shared/hooks/useMediaQuery.js';
import { Spinner } from '../../../shared/ui/Spinner.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { useTemplate } from '../../../templates/TemplateProvider.jsx';
import { CardZoom } from '../../cards/components/CardZoom.jsx';
import { goalOf } from '../../series/domain/goals.js';
import { pageLabel as labelOf } from '../domain/physicalBinder.js';
import { useArrange } from '../hooks/useArrange.js';
import { useBinderKeys, useSwipe } from '../hooks/useBinderGestures.js';
import { useBinderLayout } from '../hooks/useBinderLayout.js';
import { useBinderPages } from '../hooks/useBinderPages.js';
import { useImmersive } from '../hooks/useImmersive.js';
import { ArrangeBar } from './arrange/ArrangeBar.jsx';
import { BinderLandmarks } from './BinderLandmarks.jsx';
import { BinderLegend } from './BinderLegend.jsx';
import { BinderNotices } from './BinderNotices.jsx';
import { BinderSettingsSheet } from './BinderSettingsSheet.jsx';
import { BinderStage } from './BinderStage.jsx';
import { BinderToolbar } from './BinderToolbar.jsx';
import { ImmersiveHeader } from './ImmersiveHeader.jsx';
import { PageMap } from './PageMap.jsx';
import { PagerBar } from './PagerBar.jsx';
import { PhysicalBinder } from './PhysicalBinder.jsx';

const spreadFor = ({ canDouble, lying, wished }) => {
  if (!canDouble) return 1;
  return lying ? 2 : wished;
};

/**
 * Une série présentée comme un classeur.
 *
 * Le but est de pouvoir comparer, page par page, avec le classeur réel posé à
 * côté : mêmes pochettes, mêmes feuilles, même sens de lecture, et en double
 * page la même règle que sur papier — la page 1 est seule à droite, le carton
 * de couverture à sa gauche, et si la dernière page tombe à gauche c'est le dos
 * du classeur qui ferme la double page.
 *
 * Deux façons de lire une pochette vide :
 *
 * - **opaque** — la carte manquante apparaît en noir, à sa place ;
 * - **transparent** — on voit au travers, comme dans un vrai classeur : la
 *   pochette donne sur la première carte possédée qui occupe le même
 *   emplacement en remontant les pages. Les colonnes s'inversent d'une page à
 *   l'autre, puisqu'on regarde l'autre face de la même feuille.
 */
export function Binder({ series, level = 1, onOpenCard }) {
  const toast = useToast();
  const { layout, changeView, changeBinder } = useBinderLayout(series, level);
  const [search, setSearch] = useState('');
  const [zoomCard, setZoomCard] = useState(null);
  /** La fenêtre ouverte : 'settings' (petit écran) ou 'binder' (« Mon classeur »). */
  const [dialog, setDialog] = useState(null);

  /*
   * Deux pages côte à côte ne tiennent que sur un écran large ou couché. En
   * dessous, une page à la fois — la préférence « double page » reste mémorisée
   * et revient dès que le modèle d'affichage le permet. Un téléphone couché
   * n'attend pas la préférence : c'est pour les deux pages qu'on l'a tourné.
   */
  const { profile, device, pointer } = useTemplate();
  const lying = device === 'phoneLandscape';
  const canDouble = profile.binderMaxSpread >= 2;
  const spread = spreadFor({ canDouble, lying, wished: layout.spread });
  // Réglages en ligne sur grand écran, dans une feuille en dessous.
  const wide = useMediaQuery('(min-width: 1024px)');

  // Le classeur n'a que les pochettes de l'objectif poursuivi.
  const goal = goalOf(series);
  const hasGoals = !!series?.goals?.length;
  const goalKey = hasGoals ? goal?.key ?? 'all' : undefined;
  const pages = useBinderPages({ seriesId: series?._id, layout, spread, level, goal: goalKey });
  const arranger = useArrange({ seriesId: series?._id, level, goal: goalKey });
  const { shellRef, immersive, toggleImmersive, leaveFallback, rotate } = useImmersive({ lying });
  const { data, goTo, seek, next, previous } = pages;
  const swipe = useSwipe({ next, previous });
  useBinderKeys({ next, previous, onEscape: leaveFallback, paused: !!zoomCard || !!dialog });

  if (!data && pages.isFetching) return <div className="grid place-items-center py-20"><Spinner /></div>;
  if (!data) return null;

  const visible = data.slots.filter((slot) => slot.page).map((slot) => slot.page);
  const pageLabel = labelOf(visible, data.volumes, data.volumePages);
  const settings = {
    layout, onChange: changeView, onBinder: changeBinder, canDouble: canDouble && !lying, page: data.page, pages: data.pages,
    search, onSearch: setSearch, onGo: goTo, onFind: pages.find,
  };
  const pageMap = {
    map: data.pageMap, stats: data.pageStats, current: visible, markComplete: !!layout.markComplete, onGo: goTo,
  };
  const turnScreen = async () => {
    if (!await rotate()) toast.info(lying ? 'Redressez le téléphone' : 'Couchez le téléphone');
  };

  return (
    <div
      ref={shellRef}
      className={cx(
        immersive
          // Plein écran : une colonne qui tient dans la fenêtre, rien à faire
          // défiler, et seulement le classeur.
          ? 'fixed inset-0 z-50 flex flex-col gap-2 overflow-hidden bg-[var(--surface-0)] p-2 sm:p-4'
          : 'space-y-3',
        immersive && lying && 'gap-1 !p-1.5',
      )}
    >
      <CardZoom card={zoomCard} open={!!zoomCard} onClose={() => setZoomCard(null)} />

      {immersive && (
        <ImmersiveHeader
          name={series?.name} pageLabel={pageLabel} goal={goal} level={level} onSeek={seek} onLeave={toggleImmersive}
          onRotate={pointer === 'coarse' && !wide ? turnScreen : null} lying={lying}
        />
      )}

      <BinderToolbar
        wide={wide} hidden={immersive} settings={settings} name={series?.name} pageLabel={pageLabel}
        onSettings={() => setDialog('settings')} onBinder={() => setDialog('binder')}
        onArrange={arranger.toggle} arranging={arranger.active}
        onFullscreen={toggleImmersive} onRotate={device === 'phone' ? turnScreen : null}
      />

      {!wide && (
        <BinderSettingsSheet
          open={dialog === 'settings'} onClose={() => setDialog(null)}
          settings={settings} pageMap={pageMap} onSeek={seek}
          onPhysical={() => setDialog('binder')} onArrange={arranger.toggle}
        />
      )}
      <PhysicalBinder
        open={dialog === 'binder'} onClose={() => setDialog(null)} layout={layout} level={level}
        hasPrintings={hasGoals} volumes={data.volumes} arrangement={data.arrangement}
        onChange={changeBinder} onArrange={arranger.apply}
      />

      <BinderLandmarks
        pageLabel={pageLabel} pages={data.pages} pageSize={data.pageSize} goal={goal} level={level}
        onSeek={seek} hidden={immersive || !wide}
      />

      {/* Toutes les pages d'un coup d'œil, et y aller d'un clic. Sur petit
          écran, elle vit dans la feuille des réglages. */}
      {wide && !immersive && <PageMap {...pageMap} compact />}

      <BinderNotices notice={data.notice} found={data.found} />
      {arranger.active && <ArrangeBar arrange={arranger} arrangement={data.arrangement} onDone={arranger.toggle} />}

      <BinderStage
        series={series} level={level} layout={layout} spread={spread} pages={pages}
        immersive={immersive} dense={immersive && lying} swipe={swipe}
        arrange={arranger.active ? { ...arranger, blanks: data.arrangement.blanks } : null}
        onOpenCard={onOpenCard} onZoom={setZoomCard}
      />
      {!(immersive && lying) && <PagerBar pageLabel={pageLabel} pages={data.pages} nav={data.nav} onPrevious={previous} onNext={next} />}
      <BinderLegend transparent={layout.transparent} hidden={immersive} />
    </div>
  );
}
