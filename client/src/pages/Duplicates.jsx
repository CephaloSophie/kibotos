import { useState } from 'react';
import { Copy, Layers, SquareStack, Tags } from 'lucide-react';
import { count, money } from '../api.js';
import {
  useCollectionCards, useCollectionMutations, useCollectionSummary, useDuplicateFacets,
  useFavorites, useQueryState,
} from '../hooks.js';
import { Chip, Select, Stat, Spinner, useToast } from '../components/ui.jsx';
import { CardGrid } from '../components/CardGrid.jsx';
import { CardDetail } from '../components/CardDetail.jsx';

const SORTS = [
  { key: 'quantity', label: 'Nombre d\'exemplaires' },
  { key: 'price', label: 'Valeur' },
  { key: 'series', label: 'Série puis numéro' },
  { key: 'index', label: 'Numéro' },
  { key: 'name', label: 'Nom' },
  { key: 'acquired', label: 'Date d\'obtention' },
];

/**
 * Module « Doublons » : toutes les cartes détenues en plusieurs exemplaires,
 * filtrables par série et par nombre de duplication.
 *
 * Les niveaux sont cumulatifs : « au moins 3 fois » contient aussi les cartes
 * détenues 4 ou 5 fois. C'est ce qui permet de voir d'un coup ce dont on
 * disposerait pour refaire une série une troisième fois.
 */
export default function Duplicates() {
  const toast = useToast();
  const [query, setQuery] = useQueryState({
    page: 1, limit: 48, sort: 'quantity', dir: 'desc', minCopies: 2,
  });
  const [detail, setDetail] = useState(null);
  const [density, setDensity] = useState(() => localStorage.getItem('density') ?? 'confort');

  const minCopies = Math.max(2, Number(query.minCopies) || 2);
  const params = {
    ...query,
    filter: 'duplicates',
    minCopies,
    seriesId: query.seriesId || undefined,
  };

  const { data: facets, isLoading: loadingFacets } = useDuplicateFacets();
  const { data: cards, isFetching } = useCollectionCards(params);
  const { data: summary } = useCollectionSummary(params);
  const { data: favData } = useFavorites();
  const m = useCollectionMutations();

  const levels = facets?.levels ?? [];
  const seriesList = facets?.series ?? [];
  const chosen = seriesList.find((s) => String(s.seriesId) === String(query.seriesId));

  const increment = async (card) => {
    await m.increment.mutateAsync({ cardId: card._id, delta: 1 });
    toast.success(`${card.number} ×${(card.quantity ?? 0) + 1}`);
  };
  const decrement = async (card) => {
    await m.increment.mutateAsync({ cardId: card._id, delta: -1 });
    toast.info(`${card.number} ×${Math.max(0, (card.quantity ?? 0) - 1)}`);
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Doublons</h1>
        <p className="mt-1 text-[0.86rem] text-muted">
          Vos cartes en plusieurs exemplaires — de quoi refaire une série, échanger ou vendre.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon={Copy}
          label="Cartes en double ou plus"
          value={count(summary?.duplicatedCards ?? 0)}
          sub={`au moins ${minCopies} exemplaires`}
          tone="accent"
        />
        <Stat
          icon={SquareStack}
          label="Exemplaires concernés"
          value={count(summary?.duplicatedCopies ?? summary?.copies ?? 0)}
          sub="une carte détenue 3 fois en compte 3"
          tone="accent"
        />
        <Stat
          icon={Layers}
          label="Duplication maximale"
          value={facets?.maxCopies ? `×${facets.maxCopies}` : '—'}
          sub="votre carte la plus répétée"
        />
        <Stat
          icon={Tags}
          label="Valeur de la sélection"
          value={money(summary?.valueEur ?? 0)}
          sub="exemplaires compris"
          tone="aqua"
        />
      </div>

      {/* ----------------------------------------------- filtres du module */}
      <div className="space-y-3">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 hide-scrollbar">
          {loadingFacets && <Spinner className="size-4" />}
          {levels.map((l) => (
            <Chip
              key={l.minCopies}
              active={minCopies === l.minCopies}
              onClick={() => setQuery({ minCopies: l.minCopies === 2 ? undefined : l.minCopies, page: 1 })}
              count={l.cards}
              title={`${l.cards} carte(s) détenues au moins ${l.minCopies} fois, soit ${l.copies} exemplaires`}
            >
              Au moins {l.minCopies} fois
            </Chip>
          ))}
          {!loadingFacets && !levels.length && (
            <p className="text-[0.84rem] text-muted">Aucun doublon pour le moment.</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-[0.78rem] text-muted">
            Série
            <Select
              value={query.seriesId ?? ''}
              onChange={(e) => setQuery({ seriesId: e.target.value || undefined, page: 1 })}
              className="w-auto min-w-52"
              aria-label="Filtrer par série"
            >
              <option value="">Toutes les séries</option>
              {seriesList.map((s) => (
                <option key={s.seriesId} value={s.seriesId}>
                  {s.name} ({s.cards})
                </option>
              ))}
            </Select>
          </label>

          <label className="flex items-center gap-1.5 text-[0.78rem] text-muted">
            Trier par
            <Select
              value={query.sort ?? 'quantity'}
              onChange={(e) => setQuery({ sort: e.target.value, page: 1 })}
              className="w-auto min-w-44"
            >
              {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </Select>
          </label>

          {chosen && (
            <span className="tabular text-[0.78rem] text-faint">
              {chosen.name} : {count(chosen.cards)} cartes, {count(chosen.copies)} exemplaires,
              jusqu'à ×{chosen.maxCopies}
            </span>
          )}
        </div>
      </div>

      <CardGrid
        cards={cards?.data}
        meta={cards?.meta}
        favorites={favData?.data ?? []}
        loading={isFetching}
        density={density}
        onDensity={(d) => { setDensity(d); localStorage.setItem('density', d); }}
        onLimit={(limit) => setQuery({ limit, page: 1 })}
        onPage={(page) => { setQuery({ page }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
        onOpen={(card) => setDetail(card._id)}
        onIncrement={increment}
        onDecrement={decrement}
        emptyTitle="Aucun doublon ne correspond"
        emptyHint="Essayez un niveau de duplication plus bas ou une autre série."
      />

      <CardDetail cardId={detail} open={!!detail} onClose={() => setDetail(null)} />
    </div>
  );
}
