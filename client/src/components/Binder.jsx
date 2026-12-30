import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgeCheck, ChevronLeft, ChevronRight, Circle, CircleDashed, Columns2, Eye, EyeOff, Grid2x2,
  Maximize2, Minimize2, Search, SlidersHorizontal, Square,
} from 'lucide-react';
import { count, levelName, money } from '../api.js';
import { useBinder, useMediaQuery } from '../hooks.js';
import { useTemplate } from '../templates/TemplateProvider.jsx';
import { Button, Input, Modal, Select, Spinner, cx } from './ui.jsx';
import { CardVisual, OwnedBadge, atLevel } from './CardTile.jsx';
import { CardZoom } from './CardZoom.jsx';
import { CardBack } from './CardBack.jsx';
import { coverStyle } from './BinderBook.jsx';
import { coverOf } from '../binderThemes.js';
import { goalOf } from '../goals.js';
import { missingPrintings } from './GoalPicker.jsx';

/** Formats de pochettes courants, du plus répandu au plus large. */
export const BINDER_FORMATS = [
  { rows: 3, cols: 3, label: '3 × 3', hint: '9 cartes — le classique' },
  { rows: 4, cols: 3, label: '4 × 3', hint: '12 cartes' },
  { rows: 4, cols: 4, label: '4 × 4', hint: '16 cartes' },
  { rows: 3, cols: 5, label: '3 × 5', hint: '15 cartes' },
  { rows: 4, cols: 5, label: '4 × 5', hint: '20 cartes' },
  { rows: 2, cols: 2, label: '2 × 2', hint: '4 cartes' },
  { rows: 2, cols: 3, label: '2 × 3', hint: '6 cartes' },
];

const storeKey = (seriesId) => `binder:${seriesId}`;

function readLayout(seriesId, fallback) {
  try {
    const raw = JSON.parse(localStorage.getItem(storeKey(seriesId)) ?? 'null');
    if (raw && raw.rows && raw.cols) {
      return {
        rows: raw.rows,
        cols: raw.cols,
        spread: raw.spread === 2 ? 2 : 1,
        transparent: raw.transparent === true,
        showEmpty: raw.showEmpty === true,
        markComplete: raw.markComplete === true,
      };
    }
  } catch { /* préférence illisible : on repart du format par défaut */ }
  return fallback;
}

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
  const seriesId = series?._id;
  // Le classeur n'a que les pochettes de l'objectif poursuivi.
  const goal = goalOf(series);
  const shellRef = useRef(null);

  const [layout, setLayout] = useState(() => readLayout(seriesId, {
    rows: series?.binder?.rows ?? 3,
    cols: series?.binder?.cols ?? 3,
    spread: series?.binder?.spread === 2 ? 2 : 1,
    transparent: series?.binder?.transparent === true,
    showEmpty: false,
    markComplete: false,
  }));
  const [request, setRequest] = useState({ page: 1 });
  const [findDraft, setFindDraft] = useState('');
  const [pageDraft, setPageDraft] = useState('');
  const [zoomCard, setZoomCard] = useState(null);
  const [turn, setTurn] = useState(null);
  const [immersive, setImmersive] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  /*
   * Deux pages côte à côte ne tiennent que sur un grand écran. En dessous,
   * le classeur s'affiche une page à la fois — la préférence « double page »
   * reste mémorisée et revient dès que l'écran le permet.
   */
  const { profile } = useTemplate();
  // Le modèle d'affichage dit, appareil par appareil, si deux pages tiennent.
  const canDouble = profile.binderMaxSpread >= 2;
  const spread = canDouble ? layout.spread : 1;
  // Réglages en ligne sur grand écran, dans une feuille en dessous.
  const wide = useMediaQuery('(min-width: 1024px)');

  useEffect(() => {
    try { localStorage.setItem(storeKey(seriesId), JSON.stringify(layout)); } catch { /* stockage refusé */ }
  }, [seriesId, layout]);

  /* Changer de format ou de niveau ramène au début : les pages n'ont plus
     la même contenance, donc l'ancien numéro ne veut plus rien dire. */
  useEffect(() => { setRequest({ page: 1 }); }, [layout.rows, layout.cols, level, goal?.key]);

  const params = useMemo(() => ({
    rows: layout.rows,
    cols: layout.cols,
    spread,
    transparent: layout.transparent ? 1 : undefined,
    level: level > 1 ? level : undefined,
    goal: series?.goals?.length ? goal?.key ?? 'all' : undefined,
    page: request.page,
    find: request.find,
    seek: request.seek,
    dir: request.dir,
    from: request.from,
  }), [layout, level, request, spread, goal?.key, series?.goals?.length]);

  const { data, isFetching } = useBinder(seriesId, params);

  const go = useCallback((page, direction) => {
    if (!page) return;
    setTurn(direction ?? null);
    setRequest({ page });
  }, []);

  const seek = (kind, dir) => {
    setTurn(dir === 'prev' ? 'prev' : 'next');
    setRequest({
      page: data?.page ?? 1,
      seek: kind,
      dir,
      from: dir === 'prev' ? data?.firstVisible ?? 1 : data?.lastVisible ?? 1,
    });
  };

  /* Plein écran : l'API du navigateur quand elle est disponible, sinon un
     recouvrement plein cadre — le classeur doit pouvoir occuper l'écran. */
  const toggleImmersive = useCallback(async () => {
    const node = shellRef.current;
    if (!node) return;
    try {
      if (!document.fullscreenElement) {
        await node.requestFullscreen?.();
        setImmersive(true);
      } else {
        await document.exitFullscreen?.();
        setImmersive(false);
      }
    } catch {
      setImmersive((v) => !v);       // navigateur qui refuse : repli maison
    }
  }, []);

  useEffect(() => {
    const onChange = () => setImmersive(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  /* Au clavier : flèches pour feuilleter, Échap pour sortir du plein écran. */
  const nav = data?.nav;

  /*
   * Balayage du doigt : sur téléphone, c'est le geste naturel pour tourner une
   * page. On ne retient que les gestes franchement horizontaux, sinon on
   * empêcherait de faire défiler l'écran.
   */
  const swipe = useRef(null);
  const onSwipeStart = useCallback((e) => {
    const t = e.touches?.[0];
    swipe.current = t ? { x: t.clientX, y: t.clientY } : null;
  }, []);
  const onSwipeEnd = useCallback((e) => {
    const start = swipe.current;
    const t = e.changedTouches?.[0];
    swipe.current = null;
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    const cible = dx < 0 ? nav?.next : nav?.prev;
    if (cible) go(cible, dx < 0 ? 'next' : 'prev');
  }, [nav, go]);

  useEffect(() => {
    const onKey = (e) => {
      if (zoomCard) return;
      if (e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(nav?.next, 'next'); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(nav?.prev, 'prev'); }
      if (e.key === 'Escape' && immersive && !document.fullscreenElement) setImmersive(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nav, go, zoomCard, immersive]);

  const submitFind = (e) => {
    e.preventDefault();
    const value = findDraft.trim();
    if (value) { setTurn(null); setRequest({ find: value }); setSettingsOpen(false); }
  };

  const submitPage = (e) => {
    e.preventDefault();
    const n = Number.parseInt(pageDraft, 10);
    if (Number.isFinite(n)) {
      const target = Math.min(data?.pages ?? 1, Math.max(1, n));
      go(target, target > (data?.page ?? 1) ? 'next' : 'prev');
      setPageDraft('');
      setSettingsOpen(false);
    }
  };

  if (!data && isFetching) return <div className="grid place-items-center py-20"><Spinner /></div>;
  if (!data) return null;

  const visible = data.slots.filter((s) => s.page);
  const pageLabel = visible.length > 1
    ? `Pages ${visible[0].page} – ${visible[visible.length - 1].page}`
    : `Page ${visible[0]?.page ?? 1}`;

  const double = data.slots.length > 1;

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

      {/* En plein écran, le reste de l'application disparaît : on redit ici de
          quelle série et de quelle fois il s'agit. */}
      {immersive && (
        <div className="flex shrink-0 items-center gap-2 px-1">
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-[0.98rem] font-semibold sm:text-lg">{series?.name}</h2>
            <p className="tabular truncate text-[0.74rem] text-muted">
              {[pageLabel, goal?.name, level > 1 ? levelName(level) : null].filter(Boolean).join(' · ')}
            </p>
          </div>

          {/* Sauter au prochain trou reste utile même sans les réglages. */}
          <Button variant="ghost" size="sm" onClick={() => seek('missing', 'next')}
            title="Page suivante qui contient une carte manquante">
            <span className="hidden sm:inline">Manquante</span>
            <ChevronRight className="size-3.5" />
          </Button>
          <Button variant="secondary" size="sm" onClick={toggleImmersive} title="Quitter le plein écran">
            <Minimize2 className="size-4" />
            <span className="hidden sm:inline">Quitter</span>
          </Button>
        </div>
      )}

      {/* ---------------------------------------------- réglages du classeur
          Grand écran : un panneau en ligne. Téléphone et tablette en
          portrait : les réglages passent derrière une icône, dans une
          feuille qui monte du bas — la page du classeur reste dégagée.
          En plein écran, il ne reste que le classeur. */}
      {wide ? (
        <div className={cx('surface flex flex-wrap items-end gap-3 rounded-2xl p-3.5', immersive && 'hidden')}>
        {/* Pleine largeur sur téléphone : le libellé complet (« 3 × 3 — 9 cartes — le
            classique ») ne tient pas dans une demi-ligne et se faisait tronquer. */}
        <label className="block min-w-0 flex-1 basis-full sm:flex-none sm:basis-auto">
          <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">Format des pochettes</span>
          <Select
            className="w-full sm:w-auto sm:min-w-44"
            value={`${layout.rows}x${layout.cols}`}
            onChange={(e) => {
              const [rows, cols] = e.target.value.split('x').map(Number);
              setLayout((l) => ({ ...l, rows, cols }));
            }}
          >
            {BINDER_FORMATS.map((f) => (
              <option key={f.label} value={`${f.rows}x${f.cols}`}>{f.label} — {f.hint}</option>
            ))}
          </Select>
        </label>

        {canDouble && (
        <div className="min-w-0 flex-1 basis-[47%] sm:flex-none sm:basis-auto">
          <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">Affichage</span>
          <div className="flex items-center gap-0.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-0.5">
            <Toggle active={layout.spread === 1} onClick={() => setLayout((l) => ({ ...l, spread: 1 }))} icon={Square}>
              <span className="sm:hidden">1 page</span>
              <span className="hidden sm:inline">Une page</span>
            </Toggle>
            <Toggle active={layout.spread === 2} onClick={() => setLayout((l) => ({ ...l, spread: 2 }))} icon={Columns2}>
              <span className="sm:hidden">2 pages</span>
              <span className="hidden sm:inline">Double page</span>
            </Toggle>
          </div>
        </div>
        )}

        {/* « Opaque / Transparent » déborde en demi-ligne sur téléphone : ligne entière. */}
        <div className="min-w-0 flex-1 basis-full sm:flex-none sm:basis-auto">
          <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">Pochettes vides</span>
          <div className="flex items-center gap-0.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-0.5">
            <Toggle
              active={!layout.transparent}
              onClick={() => setLayout((l) => ({ ...l, transparent: false }))}
              icon={EyeOff}
              title="La carte manquante apparaît en noir, à sa place"
            >
              Opaque
            </Toggle>
            <Toggle
              active={layout.transparent}
              onClick={() => setLayout((l) => ({ ...l, transparent: true }))}
              icon={Eye}
              title="On voit au travers : la carte possédée qui occupe la même pochette, pages précédentes"
            >
              Transparent
            </Toggle>
          </div>
        </div>

        {/* En transparent, les pochettes vides se fondent dans les cartes vues
            au travers : ce repère redessine la grille du classeur. */}
        {layout.transparent && (
          <div className="min-w-0 flex-1 basis-full sm:flex-none sm:basis-auto">
            <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">Repères</span>
            <div className="flex items-center gap-0.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-0.5">
              <Toggle
                active={!!layout.showEmpty}
                onClick={() => setLayout((l) => ({ ...l, showEmpty: !l.showEmpty }))}
                icon={Grid2x2}
                title="Assombrir les pochettes vides et numéroter leur place dans la page"
              >
                Marquer les places vides
              </Toggle>
            </div>
          </div>
        )}

        <div className="min-w-0 flex-1 basis-full sm:flex-none sm:basis-auto">
          <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">Pages</span>
          <div className="flex items-center gap-0.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-0.5">
            <Toggle
              active={!!layout.markComplete}
              onClick={() => setLayout((l) => ({ ...l, markComplete: !l.markComplete }))}
              icon={BadgeCheck}
              title="Afficher une marque sur chaque page dont toutes les pochettes sont garnies"
            >
              Marquer les pages complètes
            </Toggle>
          </div>
        </div>

        <form onSubmit={submitFind} className="min-w-0 flex-1 basis-56">
          <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">
            Aller à la page d'une carte
          </span>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
            <Input
              value={findDraft}
              onChange={(e) => setFindDraft(e.target.value)}
              placeholder="N° ou nom — ex. 51, 051/103, Dracolosse"
              className="pl-9"
            />
          </div>
        </form>

        <form onSubmit={submitPage}>
          <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">Page exacte</span>
          <div className="flex items-center gap-1.5">
            <Input
              value={pageDraft}
              onChange={(e) => setPageDraft(e.target.value)}
              inputMode="numeric"
              placeholder={String(data.page)}
              className="w-20 text-center"
              aria-label="Numéro de page"
            />
            <Button type="submit" variant="secondary">Aller</Button>
          </div>
        </form>


          <div className="ml-auto">
            <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">Écran</span>
            <Button variant="secondary" onClick={toggleImmersive} title="Afficher le classeur en plein écran">
              {immersive ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
              {immersive ? 'Quitter' : 'Plein écran'}
            </Button>
          </div>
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
        <Modal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          title="Réglages du classeur"
          subtitle={canDouble ? undefined : "Sur cet écran, une page à la fois"}
          size="md"
        >
          {/* Une grille et non une colonne flex : les « flex-1 basis-* » du
              panneau de bureau y deviendraient des hauteurs. */}
          <div className="grid gap-4">
        {/* Pleine largeur sur téléphone : le libellé complet (« 3 × 3 — 9 cartes — le
            classique ») ne tient pas dans une demi-ligne et se faisait tronquer. */}
        <label className="block min-w-0 flex-1 basis-full sm:flex-none sm:basis-auto">
          <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">Format des pochettes</span>
          <Select
            className="w-full sm:w-auto sm:min-w-44"
            value={`${layout.rows}x${layout.cols}`}
            onChange={(e) => {
              const [rows, cols] = e.target.value.split('x').map(Number);
              setLayout((l) => ({ ...l, rows, cols }));
            }}
          >
            {BINDER_FORMATS.map((f) => (
              <option key={f.label} value={`${f.rows}x${f.cols}`}>{f.label} — {f.hint}</option>
            ))}
          </Select>
        </label>

        {canDouble && (
        <div className="min-w-0 flex-1 basis-[47%] sm:flex-none sm:basis-auto">
          <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">Affichage</span>
          <div className="flex items-center gap-0.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-0.5">
            <Toggle active={layout.spread === 1} onClick={() => setLayout((l) => ({ ...l, spread: 1 }))} icon={Square}>
              <span className="sm:hidden">1 page</span>
              <span className="hidden sm:inline">Une page</span>
            </Toggle>
            <Toggle active={layout.spread === 2} onClick={() => setLayout((l) => ({ ...l, spread: 2 }))} icon={Columns2}>
              <span className="sm:hidden">2 pages</span>
              <span className="hidden sm:inline">Double page</span>
            </Toggle>
          </div>
        </div>
        )}

        {/* « Opaque / Transparent » déborde en demi-ligne sur téléphone : ligne entière. */}
        <div className="min-w-0 flex-1 basis-full sm:flex-none sm:basis-auto">
          <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">Pochettes vides</span>
          <div className="flex items-center gap-0.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-0.5">
            <Toggle
              active={!layout.transparent}
              onClick={() => setLayout((l) => ({ ...l, transparent: false }))}
              icon={EyeOff}
              title="La carte manquante apparaît en noir, à sa place"
            >
              Opaque
            </Toggle>
            <Toggle
              active={layout.transparent}
              onClick={() => setLayout((l) => ({ ...l, transparent: true }))}
              icon={Eye}
              title="On voit au travers : la carte possédée qui occupe la même pochette, pages précédentes"
            >
              Transparent
            </Toggle>
          </div>
        </div>

        {/* En transparent, les pochettes vides se fondent dans les cartes vues
            au travers : ce repère redessine la grille du classeur. */}
        {layout.transparent && (
          <div className="min-w-0 flex-1 basis-full sm:flex-none sm:basis-auto">
            <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">Repères</span>
            <div className="flex items-center gap-0.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-0.5">
              <Toggle
                active={!!layout.showEmpty}
                onClick={() => setLayout((l) => ({ ...l, showEmpty: !l.showEmpty }))}
                icon={Grid2x2}
                title="Assombrir les pochettes vides et numéroter leur place dans la page"
              >
                Marquer les places vides
              </Toggle>
            </div>
          </div>
        )}

        <div className="min-w-0 flex-1 basis-full sm:flex-none sm:basis-auto">
          <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">Pages</span>
          <div className="flex items-center gap-0.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-0.5">
            <Toggle
              active={!!layout.markComplete}
              onClick={() => setLayout((l) => ({ ...l, markComplete: !l.markComplete }))}
              icon={BadgeCheck}
              title="Afficher une marque sur chaque page dont toutes les pochettes sont garnies"
            >
              Marquer les pages complètes
            </Toggle>
          </div>
        </div>

        <form onSubmit={submitFind} className="min-w-0 flex-1 basis-56">
          <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">
            Aller à la page d'une carte
          </span>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
            <Input
              value={findDraft}
              onChange={(e) => setFindDraft(e.target.value)}
              placeholder="N° ou nom — ex. 51, 051/103, Dracolosse"
              className="pl-9"
            />
          </div>
        </form>

        <form onSubmit={submitPage}>
          <span className="mb-1.5 block text-[0.72rem] font-medium text-[var(--text-2)]">Page exacte</span>
          <div className="flex items-center gap-1.5">
            <Input
              value={pageDraft}
              onChange={(e) => setPageDraft(e.target.value)}
              inputMode="numeric"
              placeholder={String(data.page)}
              className="w-20 text-center"
              aria-label="Numéro de page"
            />
            <Button type="submit" variant="secondary">Aller</Button>
          </div>
        </form>


            <PageMap
              map={data.pageMap}
              stats={data.pageStats}
              current={visible.map((v) => v.page)}
              markComplete={!!layout.markComplete}
              onGo={(pg) => { setSettingsOpen(false); go(pg, pg > (visible[0]?.page ?? 1) ? 'next' : 'prev'); }}
            />

            {/* Sauter directement à une page qui a encore un trou. */}
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => { setSettingsOpen(false); seek('missing', 'prev'); }}>
                <ChevronLeft className="size-4" /> Manquante
              </Button>
              <Button variant="secondary" onClick={() => { setSettingsOpen(false); seek('missing', 'next'); }}>
                Manquante <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* ------------------------------------------------------- repères */}
      <div className={cx('flex flex-wrap items-center justify-between gap-2', (immersive || !wide) && 'hidden')}>
        <p className="tabular text-[0.84rem]">
          <span className="font-semibold">{pageLabel}</span>
          <span className="text-muted"> sur {count(data.pages)} · {data.pageSize} pochettes</span>
          {goal && <span className="text-accent"> · {goal.name}</span>}
          {level > 1 && <span className="text-accent"> · {levelName(level)}</span>}
        </p>

        {/* Sauter directement à une page qui a encore un trou. */}
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" onClick={() => seek('missing', 'prev')}
            title="Page précédente qui contient une carte manquante">
            <ChevronLeft className="size-3.5" /> Manquante
          </Button>
          <Button variant="ghost" size="sm" onClick={() => seek('missing', 'next')}
            title="Page suivante qui contient une carte manquante">
            Manquante <ChevronRight className="size-3.5" />
          </Button>
          <span className="hidden sm:block">
            <Button variant="ghost" size="sm" onClick={() => seek('owned', 'next')}
              title="Page suivante qui contient une carte possédée">
              Possédée <ChevronRight className="size-3.5" />
            </Button>
          </span>
        </div>
      </div>

      {/* Toutes les pages d'un coup d'œil, et y aller d'un clic. Sur petit
          écran, elle vit dans la feuille des réglages. */}
      {wide && !immersive && (
        <PageMap
          map={data.pageMap}
          stats={data.pageStats}
          current={visible.map((v) => v.page)}
          markComplete={!!layout.markComplete}
          onGo={(pg) => go(pg, pg > (visible[0]?.page ?? 1) ? 'next' : 'prev')}
          compact
        />
      )}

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

      {/* --------------------------------------------------------- classeur */}
      <div
        className={cx('relative', immersive && 'flex min-h-0 flex-1')}
        onTouchStart={onSwipeStart}
        onTouchEnd={onSwipeEnd}
      >
        <div
          className={cx(
            'rounded-[var(--tpl-binder-radius)] border border-[var(--line-strong)] p-2.5 shadow-[var(--shadow-card)] sm:p-4',
            // `background` et non `bg-` : la coque du modèle est un dégradé.
            '[background:var(--tpl-binder-shell)]',
            isFetching && 'opacity-70 transition-opacity',
            immersive && 'flex min-h-0 w-full flex-1 flex-col',
          )}
        >
          <div
            key={`${data.page}-${spread}-${layout.transparent}`}
            className={cx(
              'tpl-binder-stage flex',
              double ? 'flex-row items-stretch gap-0' : 'flex-col gap-2.5',
              immersive && 'min-h-0 flex-1 justify-center',
            )}
            onAnimationEnd={() => setTurn(null)}
          >
            {data.slots.map((slot, i) => (
              /* La reliure est posée ENTRE les deux planches, pas dans l'une
                 d'elles : sinon la page de droite perd sa largeur et les deux
                 côtés du classeur n'ont plus le même format. */
              <Fragment key={slot.cover ?? `page-${slot.page}`}>
                {i > 0 && double && (
                  <Spine
                    rows={layout.rows}
                    onPrev={nav?.prev ? () => go(nav.prev, 'prev') : null}
                    onNext={nav?.next ? () => go(nav.next, 'next') : null}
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
                      cards={slot.cards}
                      ghosts={slot.ghosts}
                      cols={layout.cols}
                      rows={layout.rows}
                      level={level}
                      immersive={immersive}
                      status={data.pageMap?.[slot.page - 1]?.status}
                      markComplete={!!layout.markComplete}
                      transparent={layout.transparent}
                      showEmpty={layout.showEmpty}
                      backImage={data.series?.backImage ?? null}
                      highlight={data.found?.page === slot.page ? data.found.index : null}
                      onOpenCard={onOpenCard}
                      onZoom={setZoomCard}
                    />
                  )}
                </div>
              </Fragment>
            ))}
          </div>
        </div>

        {/* Feuilleter : les deux flèches restent à portée, au milieu du classeur. */}
        <PageArrow side="left" disabled={!nav?.prev} onClick={() => go(nav?.prev, 'prev')} />
        <PageArrow side="right" disabled={!nav?.next} onClick={() => go(nav?.next, 'next')} />
      </div>

      {/* Sur petit écran il n'y a pas de reliure : on feuillette avec cette
          barre, aux cibles larges, et par balayage du doigt. */}
      <div className="flex shrink-0 items-center justify-center gap-2 lg:hidden">
        <Button
          variant="secondary"
          onClick={() => go(nav?.prev, 'prev')}
          disabled={!nav?.prev}
          aria-label="Page précédente"
          className="min-w-14"
        >
          <ChevronLeft className="size-5" />
        </Button>
        <span className="tabular min-w-28 text-center text-[0.84rem] font-semibold">
          {pageLabel}
          <span className="block text-[0.72rem] font-normal text-muted">sur {count(data.pages)}</span>
        </span>
        <Button
          variant="secondary"
          onClick={() => go(nav?.next, 'next')}
          disabled={!nav?.next}
          aria-label="Page suivante"
          className="min-w-14"
        >
          <ChevronRight className="size-5" />
        </Button>
      </div>

      <div className={cx('space-y-1.5', immersive && 'hidden')}>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-[0.74rem] text-faint">
          <span>Flèches ← → pour feuilleter</span>
          <span className="opacity-40">·</span>
          <span>Clic sur une pochette pour la fiche</span>
          <span className="opacity-40">·</span>
          <span>
            {layout.transparent
              ? 'Pochette vide : on voit à travers le plastique, jusqu\'à la première carte posée'
              : 'Pochette vide = carte manquante'}
          </span>
        </div>

        {/* Ce qu'on voit dépend du nombre de feuilles traversées : il faut le dire. */}
        {layout.transparent && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center text-[0.72rem] text-faint">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center gap-[2px] rounded-full bg-ink-950/55 px-1 py-[3px]">
                <span className="block size-[3px] rounded-full bg-white/75" />
              </span>
              1 feuille traversée : le <strong className="font-semibold text-[var(--text-2)]">dos</strong> de la carte d'en face
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center gap-[2px] rounded-full bg-ink-950/55 px-1 py-[3px]">
                <span className="block size-[3px] rounded-full bg-white/75" />
                <span className="block size-[3px] rounded-full bg-white/75" />
              </span>
              2 feuilles : son <strong className="font-semibold text-[var(--text-2)]">recto</strong>, et ainsi de suite
            </span>
            <span>Plus c'est loin, plus c'est effacé</span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- morceaux */

/**
 * Toutes les pages du classeur d'un coup d'œil.
 *
 * Chaque case porte son numéro et une jauge de remplissage : la longueur dit
 * combien de pochettes sont garnies, la marque dit « complète » — rien ne se
 * lit à la seule couleur. Un clic mène à la page.
 */
function PageMap({ map, stats, current, markComplete, onGo, compact }) {
  if (!map?.length) return null;

  return (
    <section aria-label="Pages du classeur" className={cx(compact && 'surface rounded-2xl px-3.5 py-3')}>
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.78rem]">
        <span className="font-semibold">{count(map.length)} page{map.length > 1 ? 's' : ''}</span>
        <PageCount icon={BadgeCheck} tone="text-mint" value={stats?.complete} label={['complète', 'complètes']} />
        <PageCount icon={CircleDashed} tone="text-accent" value={stats?.partial} label={['incomplète', 'incomplètes']} />
        <PageCount icon={Circle} tone="text-faint" value={stats?.empty} label={['vide', 'vides']} />
      </div>

      <div
        className={cx(
          'flex flex-wrap gap-1.5 overflow-y-auto',
          compact ? 'max-h-24' : 'max-h-56',
        )}
      >
        {map.map((pg) => {
          const here = current.includes(pg.page);
          const share = pg.slots ? pg.owned / pg.slots : 0;
          const done = pg.status === 'complete';
          return (
            <button
              key={pg.page}
              type="button"
              onClick={() => onGo(pg.page)}
              aria-current={here ? 'page' : undefined}
              title={`Page ${pg.page} — ${pg.owned} / ${pg.slots} pochettes garnies${done ? ' · complète' : pg.owned === 0 ? ' · vide' : ''}`}
              className={cx(
                'relative flex flex-col items-center justify-center overflow-hidden rounded-lg border transition-colors',
                compact ? 'h-10 w-9' : 'h-12 w-11',
                here
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-1)]'
                  : pg.owned === 0
                    ? 'border-dashed border-[var(--line-strong)] text-[var(--text-3)] hover:text-[var(--text-1)]'
                    : 'border-[var(--line)] bg-[var(--surface-2)] text-[var(--text-2)] hover:text-[var(--text-1)]',
              )}
            >
              <span className="tabular text-[0.74rem] font-semibold leading-none">{pg.page}</span>
              {markComplete && done && <BadgeCheck className="mt-0.5 size-3 text-mint" aria-hidden />}
              <span className="absolute inset-x-1 bottom-1 h-[3px] overflow-hidden rounded-full bg-[var(--viz-track)]">
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${share * 100}%`, background: done ? 'var(--c-mint)' : 'var(--viz-3)' }}
                />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function PageCount({ icon: Icon, tone, value, label }) {
  return (
    <span className="tabular inline-flex items-center gap-1 text-muted">
      <Icon className={cx('size-3.5', tone)} aria-hidden />
      <span className="font-semibold text-[var(--text-1)]">{count(value ?? 0)}</span> {(value ?? 0) > 1 ? label[1] : label[0]}
    </span>
  );
}

function Toggle({ active, onClick, icon: Icon, title, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cx(
        'inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 text-[0.8rem] font-medium transition-colors sm:flex-none sm:px-3',
        active ? 'bg-[var(--surface-3)] text-[var(--text-1)]' : 'text-[var(--text-3)] hover:text-[var(--text-1)]',
      )}
    >
      <Icon className="size-3.5" />
      {children}
    </button>
  );
}

/**
 * Reliure centrale : les anneaux, et les deux boutons de page au milieu.
 *
 * C'est là qu'on met les doigts sur un vrai classeur : les flèches sont donc
 * au centre, entre les deux planches, anneaux au-dessus et au-dessous.
 */
function Spine({ rows, onPrev, onNext }) {
  const half = Math.max(1, Math.round(Math.max(2, rows) / 2));

  return (
    <div className="relative flex w-12 shrink-0 flex-col items-center justify-center gap-3 lg:w-16">
      {/* Pli du classeur : une ombre qui creuse, et l'axe des anneaux. */}
      <span
        className="pointer-events-none absolute inset-y-0 left-1/2 w-10 -translate-x-1/2"
        style={{
          background: 'linear-gradient(90deg, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0.05) 38%, rgba(255,255,255,0.05) 50%, rgba(0,0,0,0.05) 62%, rgba(0,0,0,0.32) 100%)',
        }}
      />
      <span className="pointer-events-none absolute inset-y-3 left-1/2 w-px -translate-x-1/2 bg-white/10" />

      <Rings n={half} />

      <div className="relative flex flex-col items-center gap-1.5">
        <SpineButton onClick={onPrev} label="Page précédente"><ChevronLeft className="size-4" /></SpineButton>
        <SpineButton onClick={onNext} label="Page suivante"><ChevronRight className="size-4" /></SpineButton>
      </div>

      <Rings n={half} />
    </div>
  );
}

const Rings = ({ n }) => (
  <div className="relative flex flex-col items-center gap-3">
    {Array.from({ length: n }).map((_, r) => (
      <span
        key={r}
        className="size-3 rounded-full border border-white/30 bg-[linear-gradient(140deg,rgba(255,255,255,0.45),rgba(255,255,255,0.04))] shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]"
      />
    ))}
  </div>
);

const SpineButton = ({ onClick, label, children }) => (
  <button
    type="button"
    onClick={onClick ?? undefined}
    disabled={!onClick}
    title={label}
    aria-label={label}
    className={cx(
      'relative grid size-10 shrink-0 place-items-center rounded-full border border-white/20',
      'bg-[linear-gradient(145deg,rgba(255,255,255,0.16),rgba(255,255,255,0.04))] text-white/85 backdrop-blur-sm',
      'transition-all duration-200 hover:scale-110 hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-ink-950',
      'focus-visible:scale-110 disabled:pointer-events-none disabled:opacity-25',
    )}
  >
    {children}
  </button>
);

/** Flèche flottante, à mi-hauteur du classeur. */
function PageArrow({ side, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={side === 'left' ? 'Page précédente' : 'Page suivante'}
      title={side === 'left' ? 'Page précédente' : 'Page suivante'}
      className={cx(
        'absolute top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full',
        'border border-[var(--line-strong)] bg-[var(--surface-1)]/90 text-[var(--text-1)] shadow-lift backdrop-blur',
        'transition-all duration-200 hover:scale-110 hover:border-[var(--accent)] hover:text-accent',
        'disabled:pointer-events-none disabled:opacity-0',
        // Le débord de 20 px ne tient que dans la marge des grands écrans (≥ 24 px) ;
        // en dessous, la marge de page du modèle peut n'en faire que 16.
        side === 'left' ? '-left-2 lg:-left-5' : '-right-2 lg:-right-5',
      )}
    >
      {side === 'left' ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}
    </button>
  );
}

/**
 * Carton de couverture : il tient la place laissée libre en double page, à la
 * couverture choisie pour le classeur de ce niveau.
 */
function BinderCover({ series, side, level }) {
  const cover = coverOf(series, level);
  const { theme } = cover;
  return (
    <div
      className={cx(
        'relative grid flex-1 place-items-center overflow-hidden rounded-2xl border border-white/10 p-6 text-center',
        side === 'left' ? 'lg:rounded-r-md' : 'lg:rounded-l-md',
      )}
      style={coverStyle(theme)}
    >
      <div className="relative space-y-1.5">
        <p className="tabular text-[0.72rem] font-bold uppercase tracking-[0.1em]" style={{ color: theme.accent }}>
          {series?.setNumber}
        </p>
        <p className="font-display text-[1.05rem] font-semibold">{cover.title}</p>
        {cover.title !== series?.name && <p className="text-[0.78rem]">{series?.name}</p>}
        <p className="pt-1 text-[0.74rem] font-medium" style={{ color: theme.accent }}>
          {side === 'left' ? 'Couverture' : 'Dos du classeur'}
          {level > 1 ? ` · ${levelName(level)}` : ''}
        </p>
      </div>
    </div>
  );
}

/** Une planche de pochettes. */
function BinderPage({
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

/** Une pochette : une carte garnie, une pochette vide, ou rien du tout. */
/*
 * Plus la carte vue au travers est loin, plus elle s'efface **et** se trouble :
 * c'est ce qui dit « ce n'est pas la carte de cette page ». Cinq pas suffisent
 * — au-delà, on ne distingue plus grand-chose dans un vrai classeur non plus.
 */
const DEPTH_FADE = [0.46, 0.34, 0.25, 0.19, 0.15];
const DEPTH_BLUR = [0.6, 1.4, 2.2, 3, 3.6];

/*
 * Quelle planche tourne, et autour de quel bord.
 *
 * En avant, la feuille qu'on vient de rabattre devient la page de **gauche** :
 * c'est elle qui pivote, sur son bord droit — la reliure. La page de droite ne
 * tourne pas, elle se découvre. En arrière, tout est inversé.
 */
function leafClass(turn, index, double) {
  if (!turn) return null;
  if (!double) return turn === 'next' ? 'tpl-leaf-fall-left' : 'tpl-leaf-fall-right';
  if (turn === 'next') return index === 0 ? 'tpl-leaf-fall-left' : 'tpl-leaf-reveal';
  return index === 1 ? 'tpl-leaf-fall-right' : 'tpl-leaf-reveal';
}

/** Numéro de la pochette dans la page — pour se repérer dans la planche. */
function SlotMark({ slot, faint }) {
  return (
    <span
      className={cx(
        'tabular pointer-events-none absolute left-1 top-1 rounded-md px-1.5 py-[1px]',
        'text-[0.6rem] font-bold leading-[1.1]',
        faint ? 'bg-[var(--surface-1)]/70 text-[var(--text-3)]' : 'bg-ink-950/70 text-white/80',
      )}
    >
      {slot}
    </span>
  );
}

/** Combien de feuilles le regard traverse : un point par page. */
function DepthMark({ depth }) {
  return (
    <span
      className="absolute right-1 top-1 flex items-center gap-[2px] rounded-full bg-ink-950/55 px-1 py-[3px] backdrop-blur-sm"
      title={`${depth} ${depth === 1 ? 'page traversée' : 'pages traversées'}`}
    >
      {Array.from({ length: Math.min(depth, 5) }).map((_, i) => (
        <span key={i} className="block size-[3px] rounded-full bg-white/75" />
      ))}
      {depth > 5 ? <span className="text-[0.5rem] font-bold leading-none text-white/75">+</span> : null}
    </span>
  );
}

function Pocket({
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

  /*
   * Pochette vide et classeur transparent : on montre ce que le plastique
   * laisse voir en remontant les pages.
   *
   * Une feuille a deux faces. À la première page traversée on regarde la
   * pochette d'en face par l'arrière : c'est le DOS de la carte qui apparaît.
   * À la suivante on retrouve un recto, puis un dos, et ainsi de suite — d'où
   * `ghost.face`. Plus on regarde loin, plus l'image s'efface : la profondeur
   * se lit à l'opacité, et se compte sur les points en haut à droite.
   */
  if (!owned && ghost) {
    const depth = ghost.depth ?? 1;
    const isBack = ghost.face === 'back';
    const step = Math.min(depth, DEPTH_FADE.length) - 1;
    const fade = DEPTH_FADE[step];
    const blur = DEPTH_BLUR[step];
    // « dos » / « recto » : sans ce mot, le numéro se confondrait avec celui
    // de la pochette elle-même.
    const provenance = `${isBack ? 'dos' : 'recto'} · ${ghost.card.number}`;

    return (
      <div
        className={cx(
          'pocket-glass group relative overflow-hidden rounded-lg border border-[var(--line)]',
          'bg-[var(--surface-2)]/70 transition-all duration-200 hover:-translate-y-0.5',
          highlighted && 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface-1)]',
        )}
      >
        <button
          type="button"
          onClick={() => onOpenCard?.(card)}
          className="block w-full text-left"
          title={`${card.number} — ${card.name} · manquante. Au travers, ${depth === 1 ? 'une page' : `${depth} pages`} plus loin : ${isBack ? 'le dos de la carte' : 'la carte'} ${ghost.card.number} (page ${ghost.page}, pochette ${ghost.slot}).`}
        >
          <span
            className="block saturate-[0.6]"
            style={{ opacity: fade, filter: `blur(${blur}px)` }}
          >
            {isBack
              ? <span className={cx(fill, 'block')}><CardBack src={backImage} /></span>
              : <CardVisual card={ghost.card} trueColor fit="contain" ratio={!immersive} />}
          </span>

          {/* Le numéro de la pochette reste lisible : c'est elle qui manque. */}
          <span className="absolute inset-0 grid place-items-center">
            <span className="tabular rounded-md border border-dashed border-[var(--line-strong)] bg-[var(--surface-1)]/70 px-1.5 py-0.5 text-[0.62rem] font-semibold text-[var(--text-2)] backdrop-blur-[1px]">
              {card.number}
            </span>
          </span>

          {/* Repère de place : la grille du classeur reste lisible même quand
              la pochette laisse voir une autre carte. */}
          {showEmpty ? (
            <>
              <span className="pointer-events-none absolute inset-0 rounded-[inherit] bg-ink-950/55 ring-1 ring-inset ring-white/15" />
              <SlotMark slot={slot} />
            </>
          ) : null}

          <DepthMark depth={depth} />

          <span className="tabular absolute inset-x-0 bottom-0 truncate bg-ink-950/60 px-1.5 py-0.5 text-center text-[0.6rem] text-white/60 backdrop-blur-sm">
            {provenance} p.{ghost.page}
          </span>
        </button>
      </div>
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
