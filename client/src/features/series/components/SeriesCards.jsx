import { money } from '../../../shared/format/numbers.js';
import { CardGrid } from '../../cards/components/CardGrid.jsx';
import { useDensity } from '../../cards/hooks/useDensity.js';
import { useTags } from '../../collection/collectionQueries.js';
import { FilterBar } from '../../collection/components/FilterBar.jsx';
import { useQuantitySteps } from '../../collection/hooks/useQuantitySteps.js';
import { useFavorites } from '../../favorites/favoriteQueries.js';
import { goalOf } from '../domain/goals.js';
import { useSeriesCards } from '../seriesQueries.js';

/** Les cartes de la série — ou de l'objectif poursuivi — en grille, filtrables, avec + et − sous chacune. */
export function SeriesCards({ series, counts, level, query, setQuery, onOpen }) {
  const [density, setDensity] = useDensity();
  const goal = goalOf(series);
  const { data: cards, isFetching } = useSeriesCards(series._id, { ...query, goal: goal?.key });
  const { data: favorites } = useFavorites();
  const { data: tags } = useTags();
  const { addCopy, removeCopy } = useQuantitySteps();
  const onlyMissing = query.filter === 'missing';

  return (
    <>
      <FilterBar
        query={query}
        onChange={setQuery}
        counts={counts}
        favorites={favorites?.data ?? []}
        tags={tags?.data ?? []}
        rarities={series.rarities ?? []}
      />

      <CardGrid
        cards={cards?.data}
        meta={cards?.meta}
        favorites={favorites?.data ?? []}
        loading={isFetching}
        level={level}
        density={density}
        onDensity={setDensity}
        onLimit={(limit) => setQuery({ limit, page: 1 })}
        onPage={(page) => { setQuery({ page }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
        onOpen={onOpen}
        onIncrement={addCopy}
        onDecrement={removeCopy}
        emptyTitle={onlyMissing ? 'Rien ne manque ici !' : 'Aucune carte ne correspond'}
        emptyHint={onlyMissing
          ? level > 1
            ? `Vous possédez ${level} exemplaires de chaque carte de cette série.`
            : goal ? `${goal.name} : vous avez tout.` : 'Vous possédez toutes les cartes de cette série.'
          : 'Ajustez les filtres ou la recherche.'}
        header={
          cards?.selectionValueEur ? (
            <span className="tabular hidden text-[0.78rem] text-faint sm:inline">
              Sélection : <span className="font-semibold text-[var(--text-2)]">{money(cards.selectionValueEur)}</span>
            </span>
          ) : null
        }
      />
    </>
  );
}
