import { useState } from 'react';
import { Maximize2, SlidersHorizontal } from 'lucide-react';
import { count } from '../../../shared/format/numbers.js';
import { useMediaQuery } from '../../../shared/hooks/useMediaQuery.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Spinner } from '../../../shared/ui/Spinner.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { useTemplate } from '../../../templates/TemplateProvider.jsx';
import { CardZoom } from '../../cards/components/CardZoom.jsx';
import { goalOf } from '../../series/domain/goals.js';
import { useBinderKeys, useSwipe } from '../hooks/useBinderGestures.js';
import { useBinderLayout } from '../hooks/useBinderLayout.js';
import { useBinderPages } from '../hooks/useBinderPages.js';
import { useImmersive } from '../hooks/useImmersive.js';
import { BinderLandmarks } from './BinderLandmarks.jsx';
import { BinderLegend } from './BinderLegend.jsx';
import { BinderSettings } from './BinderSettings.jsx';
import { BinderSettingsSheet } from './BinderSettingsSheet.jsx';
import { BinderStage } from './BinderStage.jsx';
import { ImmersiveHeader } from './ImmersiveHeader.jsx';
import { PageMap } from './PageMap.jsx';
import { PagerBar } from './PagerBar.jsx';
import { SettingsField } from './SettingsField.jsx';

/**
 * Une série présentée comme un classeur.
 *
 * Le but est de pouvoir comparer, page par page, avec le classeur réel posé à
 * côté : même format de pochettes, même sens de lecture, et en double page la
 * même règle que sur papier — la page 1 est seule à droite, le carton de
 * couverture à sa gauche, et si la dernière page tombe à gauche c'est le dos du
 * classeur qui ferme la double page.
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
  const [layout, changeLayout] = useBinderLayout(series);
  const [search, setSearch] = useState('');
  const [zoomCard, setZoomCard] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  /*
   * Deux pages côte à côte ne tiennent que sur un grand écran. En dessous, le
   * classeur s'affiche une page à la fois — la préférence « double page » reste
   * mémorisée et revient dès que le modèle d'affichage le permet.
   */
  const { profile } = useTemplate();
  const canDouble = profile.binderMaxSpread >= 2;
  const spread = canDouble ? layout.spread : 1;
  // Réglages en ligne sur grand écran, dans une feuille en dessous.
  const wide = useMediaQuery('(min-width: 1024px)');

  // Le classeur n'a que les pochettes de l'objectif poursuivi.
  const goal = goalOf(series);
  const pages = useBinderPages({
    seriesId: series?._id, layout, spread, level, goal: series?.goals?.length ? goal?.key ?? 'all' : undefined,
  });
  const { shellRef, immersive, toggleImmersive, leaveFallback } = useImmersive();
  const { data, goTo, seek, next, previous } = pages;
  const swipe = useSwipe({ next, previous });
  useBinderKeys({ next, previous, onEscape: leaveFallback, paused: !!zoomCard });

  if (!data && pages.isFetching) return <div className="grid place-items-center py-20"><Spinner /></div>;
  if (!data) return null;

  const visible = data.slots.filter((slot) => slot.page).map((slot) => slot.page);
  const pageLabel = visible.length > 1 ? `Pages ${visible[0]} – ${visible.at(-1)}` : `Page ${visible[0] ?? 1}`;
  const settings = {
    layout, onChange: changeLayout, canDouble, page: data.page, pages: data.pages,
    search, onSearch: setSearch, onGo: goTo, onFind: pages.find,
  };
  const pageMap = {
    map: data.pageMap, stats: data.pageStats, current: visible, markComplete: !!layout.markComplete, onGo: goTo,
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
      )}
    >
      <CardZoom card={zoomCard} open={!!zoomCard} onClose={() => setZoomCard(null)} />

      {immersive && (
        <ImmersiveHeader name={series?.name} pageLabel={pageLabel} goal={goal} level={level} onSeek={seek} onLeave={toggleImmersive} />
      )}

      {wide ? (
        <div className={cx('surface flex flex-wrap items-end gap-3 rounded-2xl p-3.5', immersive && 'hidden')}>
          <BinderSettings {...settings} />
          <SettingsField label="Écran" className="ml-auto">
            <Button variant="secondary" onClick={toggleImmersive} title="Afficher le classeur en plein écran">
              <Maximize2 className="size-4" />
              Plein écran
            </Button>
          </SettingsField>
        </div>
      ) : (
        <div className={cx('flex items-center gap-2', immersive && 'hidden')}>
          <p className="tabular min-w-0 flex-1 truncate text-[0.84rem]">
            <span className="font-semibold">{pageLabel}</span>
            <span className="text-muted"> sur {count(data.pages)}</span>
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSettingsOpen(true)}
            aria-haspopup="dialog"
            title="Réglages du classeur"
          >
            <SlidersHorizontal className="size-4" /> Réglages
          </Button>
          <Button variant="secondary" size="icon" onClick={toggleImmersive} title="Afficher le classeur en plein écran" aria-label="Plein écran">
            <Maximize2 className="size-4" />
          </Button>
        </div>
      )}

      {!wide && (
        <BinderSettingsSheet
          open={settingsOpen} onClose={() => setSettingsOpen(false)}
          settings={settings} pageMap={pageMap} onSeek={seek}
        />
      )}

      <BinderLandmarks
        pageLabel={pageLabel} pages={data.pages} pageSize={data.pageSize} goal={goal} level={level}
        onSeek={seek} hidden={immersive || !wide}
      />

      {/* Toutes les pages d'un coup d'œil, et y aller d'un clic. Sur petit
          écran, elle vit dans la feuille des réglages. */}
      {wide && !immersive && <PageMap {...pageMap} compact />}

      {data.notice && (
        <p className="rounded-xl border border-volt-400/35 bg-volt-400/10 px-3 py-2 text-[0.82rem] text-accent">
          {data.notice}
        </p>
      )}
      {data.found && (
        <p className="rounded-xl border border-mint-500/35 bg-mint-500/10 px-3 py-2 text-[0.82rem] text-mint">
          {data.found.number} se trouve page {data.found.page}, pochette {data.found.slot}.
        </p>
      )}

      <BinderStage
        series={series} level={level} layout={layout} spread={spread} pages={pages}
        immersive={immersive} swipe={swipe} onOpenCard={onOpenCard} onZoom={setZoomCard}
      />
      <PagerBar pageLabel={pageLabel} pages={data.pages} nav={data.nav} onPrevious={previous} onNext={next} />
      <BinderLegend transparent={layout.transparent} hidden={immersive} />
    </div>
  );
}
