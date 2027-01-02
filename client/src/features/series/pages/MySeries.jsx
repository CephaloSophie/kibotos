import { useState } from 'react';
import { Boxes, ChevronDown, ChevronRight, Heart, Plus, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { count, plural } from '../../../shared/format/numbers.js';
import { useQueryState } from '../../../shared/hooks/useQueryState.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Chip } from '../../../shared/ui/Chip.jsx';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { FilterRow } from '../../../shared/ui/FilterRow.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Pagination } from '../../../shared/ui/Pagination.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { Spinner } from '../../../shared/ui/Spinner.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { WALL_ORDERS } from '../../binders/domain/binderWall.js';
import { BinderCount } from '../components/BinderCount.jsx';
import { BinderWall } from '../components/BinderWall.jsx';
import { NewCustomSeries } from '../components/NewCustomSeries.jsx';
import { SeriesRow } from '../components/SeriesRow.jsx';
import { SeriesShelf } from '../components/SeriesShelf.jsx';
import { SHELF_VIEWS, ShelfViews } from '../components/ShelfViews.jsx';
import { useSeriesList } from '../seriesQueries.js';

const SORTS = [
  { key: 'completion', label: 'Progression' },
  { key: 'name', label: 'Nom' },
  { key: 'owned', label: 'Exemplaires' },
  { key: 'value', label: 'Valeur possédée' },
  { key: 'recent', label: 'Modifiées récemment' },
];

/** Le choix retenu par le navigateur, sinon le premier. */
const savedAmong = (choices, key) => (choices.find((c) => c.key === localStorage.getItem(key)) ?? choices[0]).key;

/**
 * « Mes séries » : celles que vous faites réellement.
 *
 * Replié, chaque série tient en un classeur (ou une ligne) qui indique combien
 * de fois vous la faites. Déplié, chaque fois devient son propre classeur, à sa
 * couverture, avec son nom et sa progression.
 */
export function MySeries() {
  const toast = useToast();
  const [query, setQuery] = useQueryState({ page: 1, limit: 12, sort: 'completion' });
  const [expand, setExpand] = useState(() => localStorage.getItem('mySeriesExpand') === '1');
  // Étagère de classeurs par défaut ; la liste détaillée reste à un clic.
  const [view, setView] = useState(() => savedAmong(SHELF_VIEWS, 'mySeriesView'));
  const chooseView = (v) => { localStorage.setItem('mySeriesView', v); setView(v); };
  const wall = view === 'wall';
  const [order, setOrder] = useState(() => savedAmong(WALL_ORDERS, 'mySeriesWall'));
  const chooseOrder = (key) => { localStorage.setItem('mySeriesWall', key); setOrder(key); };
  const [creating, setCreating] = useState(false);

  const { data, isFetching } = useSeriesList({ ...query, tracked: 'true', withCards: view === 'list' ? 8 : 0 }, { enabled: !wall });
  const list = data?.data ?? [];
  const starred = query.starred === 'true';
  const showStarred = (on) => setQuery({ starred: on ? 'true' : undefined, page: 1 });

  const toggleExpand = () => {
    setExpand((v) => {
      localStorage.setItem('mySeriesExpand', v ? '0' : '1');
      return !v;
    });
  };

  const none = (
    <EmptyState
      icon={Boxes}
      title="Aucune série suivie"
      action={<Button as={Link} to="/series" variant="primary"><Boxes className="size-4" /> Choisir mes séries</Button>}
    >
      Marquez une série comme « suivie » dans le catalogue, ou créez une série personnelle
      pour y ranger des cartes qu'aucun import ne déclare.
    </EmptyState>
  );

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">Mes séries</h1>
          <p className="mt-1 text-[0.86rem] text-muted max-sm:hidden">
            Les séries que vous collectionnez, et combien de fois vous les faites.
          </p>
          <BinderCount />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setCreating(true)}>
            <Plus className="size-4" /> Série personnelle
          </Button>
          <Button as={Link} to="/series" variant="ghost" className="max-sm:hidden">
            <Boxes className="size-4" /> Catalogue
          </Button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
          <Input
            defaultValue={query.q ?? ''}
            onChange={(e) => setQuery({ q: e.target.value || undefined, page: 1 })}
            placeholder="Nom, code ou numéro de série…"
            className="pl-9"
            aria-label="Rechercher une de mes séries"
          />
        </div>

        <FilterRow>
          <ShelfViews view={view} onChange={chooseView} />

          <Chip active={starred} onClick={() => showStarred(!starred)} title="Seulement les classeurs marqués d'un cœur">
            <Heart className="size-3.5" fill={starred ? 'currentColor' : 'none'} /> Favoris
          </Chip>

          {!wall && (
            <Chip active={expand} onClick={toggleExpand}>
              {expand ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
              {view === 'shelf' ? 'Un classeur par fois' : 'Détailler chaque fois'}
            </Chip>
          )}

          <Select
            value={wall ? order : query.sort ?? 'completion'}
            onChange={(e) => (wall ? chooseOrder(e.target.value) : setQuery({ sort: e.target.value, page: 1 }))}
            className="w-auto min-w-44"
            aria-label="Trier mes séries"
          >
            {(wall ? WALL_ORDERS : SORTS).map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </Select>

          {query.q && (
            <Chip onClick={() => setQuery({ q: undefined, page: 1 })}>
              <X className="size-3.5" /> Effacer
            </Chip>
          )}
        </FilterRow>
      </div>

      {wall ? (
        <BinderWall order={order} search={query.q} starred={starred} empty={none} />
      ) : isFetching && !list.length ? (
        <div className="grid place-items-center py-20"><Spinner /></div>
      ) : !list.length && starred ? (
        <EmptyState
          icon={Heart}
          title="Aucun classeur favori"
          action={<Button onClick={() => showStarred(false)}>Voir tous mes classeurs</Button>}
        >
          Touchez le cœur d'un classeur pour le retrouver ici, et dans la bibliothèque du téléphone.
        </EmptyState>
      ) : !list.length ? (
        none
      ) : (
        <>
          <p className="tabular text-[0.8rem] text-muted">
            {count(data.meta.total)} série{plural(data.meta.total)} suivie{plural(data.meta.total)}
            {data.meta.pages > 1 && <span className="text-faint"> · page {data.meta.page} sur {data.meta.pages}</span>}
          </p>

          {view === 'shelf' ? (
            <SeriesShelf list={list} expand={expand} starred={starred} loading={isFetching} />
          ) : (
            <div className={cx('space-y-3', isFetching && 'opacity-60')}>
              {list.map((s) => <SeriesRow key={s._id} series={s} expand={expand} />)}
            </div>
          )}

          <Pagination
            meta={data.meta}
            onPage={(page) => { setQuery({ page }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            className="pt-2"
          />
        </>
      )}

      <NewCustomSeries open={creating} onClose={() => setCreating(false)} onDone={(name, warning) => (warning ? toast.error(`« ${name} » créée, mais pas suivie. ${warning}`) : toast.success(`« ${name} » créée`))} />
    </div>
  );
}
