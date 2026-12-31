import { useMemo } from 'react';
import { ArrowLeftRight, Boxes } from 'lucide-react';
import { Link } from 'react-router-dom';
import { count, money } from '../../../shared/format/numbers.js';
import { useQueryState } from '../../../shared/hooks/useQueryState.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Chip } from '../../../shared/ui/Chip.jsx';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { Pagination } from '../../../shared/ui/Pagination.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { SkeletonGrid } from '../../../shared/ui/SkeletonGrid.jsx';
import { Stat } from '../../../shared/ui/Stat.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { useTrackedSeries } from '../../series/seriesQueries.js';
import { MovementCard } from '../components/MovementCard.jsx';
import { MOVEMENT_ICONS } from '../domain/movementHelp.js';
import { MOVEMENT_KINDS } from '../domain/movementKinds.js';
import { useMovementMutations } from '../movementMutations.js';
import { useMovements } from '../movementQueries.js';

/**
 * Historique des cartes qui ont quitté la collection — et de celles reçues en
 * retour. Chaque mouvement reste annulable : annuler remet exactement l'état
 * d'avant, ce qui rend l'enregistrement sans risque.
 */
export function Movements() {
  const [query, setQuery] = useQueryState({});
  const toast = useToast();
  const { cancelMovement } = useMovementMutations();
  const { data: seriesData } = useTrackedSeries();
  const series = seriesData?.data ?? [];

  const params = useMemo(() => ({
    kind: query.type || undefined,
    seriesId: query.serie || undefined,
    page: query.page || 1,
    limit: 25,
  }), [query]);

  const { data, isLoading } = useMovements(params);
  const totals = data?.totals ?? [];

  const cancel = async (m) => {
    try {
      await cancelMovement.mutateAsync({ id: m._id });
      toast.success('Mouvement annulé — la collection est revenue à son état d\'avant');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Échanges et cessions</h1>
          <p className="mt-1 text-sm text-slate-400">
            Ce qui est parti, ce qui est arrivé en retour, et quand.
          </p>
        </div>
        <Link to="/inventaire"><Button variant="ghost"><Boxes className="size-4" /> Inventaire</Button></Link>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Object.entries(MOVEMENT_KINDS).map(([key, meta]) => {
          const t = totals.find((x) => x.kind === key);
          const Icon = MOVEMENT_ICONS[key];
          return (
            <Stat
              key={key}
              label={meta.label}
              value={count(t?.cartes ?? 0)}
              icon={Icon}
              sub={key === 'sale' && t?.encaisseEur ? `encaissé ${money(t.encaisseEur)}` : 'carte(s)'}
              tone={key === 'loss' ? 'danger' : key === 'sale' ? 'success' : 'neutral'}
            />
          );
        })}
      </section>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-wrap gap-2">
          {Object.entries(MOVEMENT_KINDS).map(([key, meta]) => (
            <Chip
              key={key}
              active={query.type === key}
              onClick={() => setQuery({ type: query.type === key ? undefined : key, page: undefined })}
            >
              {meta.label}
            </Chip>
          ))}
        </div>
        <Select
          className="ml-auto w-auto"
          value={query.serie ?? ''}
          onChange={(e) => setQuery({ serie: e.target.value || undefined, page: undefined })}
        >
          <option value="">Toutes les séries</option>
          {series.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
        </Select>
      </div>

      {isLoading && !data ? <SkeletonGrid n={4} /> : null}

      {data?.data?.length ? (
        <>
          <ul className="space-y-3">
            {data.data.map((m) => (
              <MovementCard key={m._id} movement={m} pending={cancelMovement.isPending} onCancel={cancel} />
            ))}
          </ul>
          <Pagination meta={data.meta} onPage={(p) => setQuery({ page: p })} />
        </>
      ) : null}

      {!isLoading && !data?.data?.length ? (
        <EmptyState icon={ArrowLeftRight} title="Aucun mouvement">
          Depuis la fiche d'une carte, le bouton « Céder cette carte » enregistre un échange,
          un don, une vente ou une perte.
        </EmptyState>
      ) : null}
    </div>
  );
}
