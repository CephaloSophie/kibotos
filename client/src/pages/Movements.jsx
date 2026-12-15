import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight, ArrowRight, Boxes, Gift, HeartCrack, RotateCcw, Tag, Undo2,
} from 'lucide-react';
import {
  Badge, Button, Chip, EmptyState, Pagination, Select, SkeletonGrid, Stat, useToast,
} from '../components/ui.jsx';
import { MOVEMENT_KINDS, count, dateLong, imageUrl, money } from '../api.js';
import { useCollectionMutations, useMovements, useQueryState, useTrackedSeries } from '../hooks.js';

const ICONS = { trade: ArrowLeftRight, gift: Gift, sale: Tag, loss: HeartCrack };
const TONES = { trade: 'volt', gift: 'neutral', sale: 'success', loss: 'danger' };

/**
 * Historique des cartes qui ont quitté la collection — et de celles reçues en
 * retour. Chaque mouvement reste annulable : annuler remet exactement l'état
 * d'avant, ce qui rend l'enregistrement sans risque.
 */
export default function Movements() {
  const [query, setQuery] = useQueryState({});
  const toast = useToast();
  const { cancelMovement } = useCollectionMutations();
  const { data: seriesData } = useTrackedSeries();
  const series = seriesData?.data ?? [];
  const [pendingId, setPendingId] = useState(null);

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
    } finally {
      setPendingId(null);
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
          const Icon = ICONS[key];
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
            {data.data.map((m) => {
              const meta = MOVEMENT_KINDS[m.kind] ?? { label: m.kind };
              const Icon = ICONS[m.kind] ?? ArrowLeftRight;
              return (
                <li
                  key={m._id}
                  className={`rounded-2xl border p-4 ${m.cancelled ? 'border-[var(--line)] bg-[var(--surface-1)] opacity-60' : 'border-[var(--line)] bg-[var(--surface-1)]'}`}
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <Badge tone={TONES[m.kind] ?? 'neutral'}>
                      <Icon className="size-3.5" /> {meta.label}
                    </Badge>
                    <span className="text-xs text-slate-400">{dateLong(m.at)}</span>
                    {m.cancelled ? <Badge tone="neutral">annulé</Badge> : null}
                    {m.priceEur !== null && m.priceEur !== undefined
                      ? <Badge tone="success">{money(m.priceEur * (m.out?.quantity ?? 1))}</Badge>
                      : null}
                    {m.out?.quantity > 1 ? <Badge tone="amber">×{m.out.quantity}</Badge> : null}

                    {!m.cancelled ? (
                      pendingId === m._id ? (
                        <span className="ml-auto flex items-center gap-2">
                          <span className="text-xs text-slate-400">Annuler ce mouvement ?</span>
                          <Button size="sm" variant="ghost" onClick={() => setPendingId(null)}>Non</Button>
                          <Button size="sm" onClick={() => cancel(m)} disabled={cancelMovement.isPending}>
                            <RotateCcw className="size-3.5" /> Oui, annuler
                          </Button>
                        </span>
                      ) : (
                        <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setPendingId(m._id)}>
                          <Undo2 className="size-3.5" /> Annuler
                        </Button>
                      )
                    ) : null}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <Face side={m.out} tone="rose" label="part" />
                    <ArrowRight className="size-4 shrink-0 text-slate-600" />
                    {m.in
                      ? <Face side={m.in} tone="emerald" label="arrive" />
                      : <span className="text-sm text-slate-500">
                        {m.kind === 'sale' ? 'Vendue' : m.kind === 'gift' ? 'Donnée' : 'Perdue'}
                      </span>}
                  </div>

                  {(m.person || m.place || m.note) ? (
                    <p className="mt-3 text-sm text-slate-400">
                      {[m.person && `avec ${m.person}`, m.place && `à ${m.place}`, m.note]
                        .filter(Boolean).join(' · ')}
                    </p>
                  ) : null}
                </li>
              );
            })}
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

function Face({ side, tone, label }) {
  const image = imageUrl(side?.card);
  return (
    <div className="flex min-w-0 items-center gap-2">
      {image ? (
        <img src={image} alt="" className="h-14 w-10 rounded object-cover"
          onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
      ) : null}
      <div className="min-w-0">
        <div className={`text-[11px] uppercase tracking-wide ${tone === 'rose' ? 'text-rose-300' : 'text-emerald-300'}`}>
          {label}
        </div>
        <div className="truncate text-sm text-slate-100">{side?.card?.name ?? 'Carte'}</div>
        <div className="text-xs text-slate-500">{side?.card?.number}</div>
      </div>
    </div>
  );
}
