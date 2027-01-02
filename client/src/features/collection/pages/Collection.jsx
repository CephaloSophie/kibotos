import { useState } from 'react';
import { ArrowLeftRight, Copy, History, NotebookTabs, Scan, Sparkles, SquareStack, Star, Tag as TagIcon, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { count, money, plural } from '../../../shared/format/numbers.js';
import { useQueryState } from '../../../shared/hooks/useQueryState.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { Stat } from '../../../shared/ui/Stat.jsx';
import { CardGrid } from '../../cards/components/CardGrid.jsx';
import { useDensity } from '../../cards/hooks/useDensity.js';
import { useFavorites } from '../../favorites/favoriteQueries.js';
import { useSeriesList } from '../../series/seriesQueries.js';
import { useCollectionCards, useCollectionSummary, useTags } from '../collectionQueries.js';
import { FilterBar } from '../components/FilterBar.jsx';
import { CheckCardModal } from '../components/check/CheckCardModal.jsx';
import { CardDetail } from '../components/detail/CardDetail.jsx';
import { useQuantitySteps } from '../hooks/useQuantitySteps.js';

/* Dans la vue globale, « manquantes » n'a pas de sens : on filtre le possédé. */
const TABS = [
  { key: 'owned', label: 'Toutes mes cartes', icon: Sparkles },
  { key: 'duplicates', label: 'Doublons', icon: Copy },
  { key: 'favorites', label: 'Favorites', icon: Star },
  { key: 'tagged', label: 'Étiquetées', icon: TagIcon },
];

const SORTS = [
  { key: 'acquired', label: "Date d'obtention" },
  { key: 'price', label: 'Valeur' },
  { key: 'quantity', label: 'Exemplaires' },
  { key: 'name', label: 'Nom' },
  { key: 'series', label: 'Série puis numéro' },
  { key: 'rarity', label: 'Rareté' },
];

export function Collection() {
  const [query, setQuery] = useQueryState({ filter: 'owned', sort: 'acquired', dir: 'desc', page: 1, limit: 48 });
  const [detail, setDetail] = useState(null);
  const [checking, setChecking] = useState(false);
  const [density, setDensity] = useDensity();

  const { data, isFetching } = useCollectionCards(query);
  const { data: summary } = useCollectionSummary(query);
  const { data: favData } = useFavorites();
  const { data: tagData } = useTags();
  const { data: seriesData } = useSeriesList({ limit: 200, sort: 'name' });
  const { addCopy, removeCopy } = useQuantitySteps();

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">Ma collection</h1>
          <p className="mt-1 text-[0.86rem] text-muted max-sm:hidden">
            Toutes les cartes obtenues, toutes séries confondues.
          </p>
        </div>
        <Button variant="secondary" onClick={() => setChecking(true)}>
          <Scan className="size-4" /> Vérifier<span className="max-sm:hidden">une carte</span>
        </Button>
      </header>

      {/* Ces pages ont quitté la navigation principale (2.2.0) : on y entre d'ici. */}
      <nav className="hide-scrollbar flex gap-2 max-sm:-mx-4 max-sm:overflow-x-auto max-sm:px-4 sm:flex-wrap" aria-label="Aller plus loin">
        {[
          { to: '/carnet', icon: NotebookTabs, label: 'Carnet d\'échange' },
          { to: '/doublons', icon: Copy, label: 'Doublons par série' },
          { to: '/favoris', icon: Star, label: 'Listes de favoris' },
          { to: '/echanges', icon: ArrowLeftRight, label: 'Échanges et sorties' },
          { to: '/historique', icon: History, label: 'Historique des ajouts' },
        ].map(({ to, icon: Icon, label }) => (
          <Button key={to} as={Link} to={to} variant="ghost" size="sm" className="shrink-0">
            <Icon className="size-4" /> {label}
          </Button>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Exemplaires au total"
          value={count(summary?.copies)}
          sub={`${count(summary?.singles)} uniques + ${count(summary?.duplicatedCopies)} en double`}
          icon={SquareStack}
          tone="volt"
        />
        <Stat
          label="Cartes différentes"
          value={count(summary?.distinct)}
          sub="références distinctes possédées"
          icon={Sparkles}
        />
        <Stat
          label="En double ou plus"
          value={count(summary?.duplicatedCopies)}
          sub={`exemplaires, sur ${count(summary?.duplicatedCards)} carte${plural(summary?.duplicatedCards ?? 0)}`}
          icon={Copy}
          tone="aqua"
        />
        <Stat
          label="Valeur"
          value={money(summary?.valueEur)}
          sub={`dont ${money(summary?.duplicatedValueEur)} en doublons`}
          icon={Wallet}
          tone="mint"
        />
      </div>

      <div className="space-y-3">
        <FilterBar
          query={query}
          onChange={setQuery}
          tabs={TABS}
          sorts={SORTS}
          favorites={favData?.data ?? []}
          tags={tagData?.data ?? []}
          placeholder="Nom, numéro, illustrateur…"
        />

        <Select
          value={query.seriesId ?? ''}
          onChange={(e) => setQuery({ seriesId: e.target.value || undefined, page: 1 })}
          className="w-full sm:max-w-xs"
          aria-label="Filtrer par série"
        >
          <option value="">Toutes les séries</option>
          {(seriesData?.data ?? []).map((s) => (
            <option key={s._id} value={s._id}>
              {s.name} ({s.stats?.ownedDistinct ?? 0}/{s.totalCards})
            </option>
          ))}
        </Select>
      </div>

      <CardGrid
        cards={data?.data}
        meta={data?.meta}
        favorites={favData?.data ?? []}
        loading={isFetching}
        density={density}
        onDensity={setDensity}
        onLimit={(limit) => setQuery({ limit, page: 1 })}
        onPage={(page) => { setQuery({ page }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
        onOpen={(card) => setDetail(card._id)}
        onIncrement={addCopy}
        onDecrement={removeCopy}
        emptyTitle="Rien ici pour l'instant"
        emptyHint="Ajoutez des cartes avec le bouton « Ajouter des cartes », ou ajustez les filtres."
      />

      <CardDetail cardId={detail} open={!!detail} onClose={() => setDetail(null)} />
      <CheckCardModal
        open={checking}
        onClose={() => setChecking(false)}
        seriesId={query.seriesId}
        onOpenDetail={(cardId) => setDetail(cardId)}
      />
    </div>
  );
}
