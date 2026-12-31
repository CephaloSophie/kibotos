import { useMemo, useState } from 'react';
import { BookOpen, Boxes, Layers, Sparkles } from 'lucide-react';
import { count, money } from '../../../shared/format/numbers.js';
import { Chip } from '../../../shared/ui/Chip.jsx';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { Field } from '../../../shared/ui/Field.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { SkeletonGrid } from '../../../shared/ui/SkeletonGrid.jsx';
import { Stat } from '../../../shared/ui/Stat.jsx';
import { CardGrid } from '../../cards/components/CardGrid.jsx';
import { useTags } from '../../collection/collectionQueries.js';
import { CardDetail } from '../../collection/components/detail/CardDetail.jsx';
import { useFavorites } from '../../favorites/favoriteQueries.js';
import { useTrackedSeries } from '../../series/seriesQueries.js';
import { useInventoryCards } from '../inventoryQueries.js';

const SCOPES = [
  { key: 'all', label: 'Tout' },
  { key: 'binder', label: 'En classeur' },
  { key: 'extras', label: 'Supplémentaires' },
  { key: 'singles', label: 'En un exemplaire' },
  { key: 'duplicated', label: 'En double ou plus' },
];

export function InventoryCards({ query, setQuery }) {
  const [detail, setDetail] = useState(null);
  const { data: seriesData } = useTrackedSeries();
  const { data: favoritesData } = useFavorites();
  const { data: tagsData } = useTags();
  const series = seriesData?.data ?? [];
  const favorites = favoritesData?.data ?? [];
  const tags = tagsData?.data ?? [];

  const scope = SCOPES.some((s) => s.key === query.portee) ? query.portee : 'all';
  const params = useMemo(() => ({
    scope,
    seriesId: query.serie || undefined,
    favorite: query.favori || undefined,
    tag: query.tag || undefined,
    q: query.q || undefined,
    sort: query.tri || undefined,
    page: query.page || 1,
    limit: 48,
  }), [scope, query]);

  const { data, isLoading } = useInventoryCards(params);
  const totals = data?.totals;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {SCOPES.map((s) => (
          <Chip key={s.key} active={scope === s.key}
            onClick={() => setQuery({ portee: s.key === 'all' ? undefined : s.key, page: undefined })}>
            {s.label}
          </Chip>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Série">
          <Select value={query.serie ?? ''} onChange={(e) => setQuery({ serie: e.target.value || undefined, page: undefined })}>
            <option value="">Toutes les séries</option>
            {series.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </Select>
        </Field>
        <Field label="Liste de favoris">
          <Select value={query.favori ?? ''} onChange={(e) => setQuery({ favori: e.target.value || undefined, page: undefined })}>
            <option value="">Toutes les cartes</option>
            {favorites.map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
          </Select>
        </Field>
        <Field label="Étiquette">
          <Select value={query.tag ?? ''} onChange={(e) => setQuery({ tag: e.target.value || undefined, page: undefined })}>
            <option value="">Toutes les étiquettes</option>
            {tags.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name}{t.count ? ` (${t.count})` : ''}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Tri">
          <Select value={query.tri ?? ''} onChange={(e) => setQuery({ tri: e.target.value || undefined, page: undefined })}>
            <option value="">Par série et numéro</option>
            <option value="extras">Supplémentaires d'abord</option>
            <option value="quantity">Exemplaires</option>
            <option value="price">Valeur</option>
            <option value="name">Nom</option>
          </Select>
        </Field>
      </div>

      {totals ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Cartes différentes" value={count(totals.cards)} icon={Layers} />
          <Stat label="Exemplaires" value={count(totals.copies)} icon={Boxes} />
          <Stat
            label={scope === 'extras' ? 'Dont supplémentaires' : 'Dont en classeur'}
            value={count(scope === 'extras' ? totals.extras : totals.binder)}
            icon={scope === 'extras' ? Layers : BookOpen}
            tone={scope === 'extras' ? 'amber' : 'neutral'}
          />
          <Stat label="Valeur de la sélection" value={money(totals.scopeValueEur)} icon={Sparkles} />
        </div>
      ) : null}

      {isLoading && !data ? <SkeletonGrid /> : null}

      {data?.data?.length ? (
        <>
          <CardGrid
            cards={data.data}
            meta={data.meta}
            onOpen={(c) => setDetail(c._id)}
            onPage={(p) => setQuery({ page: p })}
          />
        </>
      ) : null}

      {!isLoading && !data?.data?.length ? (
        <EmptyState icon={Boxes} title="Rien dans cette sélection">
          Aucune carte ne correspond à cette portée et à ces filtres.
        </EmptyState>
      ) : null}

      <CardDetail cardId={detail} open={!!detail} onClose={() => setDetail(null)} />
    </div>
  );
}
