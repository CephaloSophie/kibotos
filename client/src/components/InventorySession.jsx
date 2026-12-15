import { useMemo, useState } from 'react';
import {
  BookOpen, Check, CheckCheck, ClipboardCheck, History, Layers, Minus, Plus,
  RotateCcw, Scale, X,
} from 'lucide-react';
import {
  Badge, Button, EmptyState, Field, Modal, ProgressBar, Select, Spinner, Stat, useToast,
} from './ui.jsx';
import { count, dateLong, money } from '../api.js';
import {
  useCollectionMutations, useInventorySession, useInventorySessions, useTrackedSeries,
} from '../hooks.js';

/**
 * Pointage physique.
 *
 * L'application fige ce qu'elle croit détenir, vous comptez les vraies cartes,
 * et l'écart se lit ligne par ligne. À la clôture, vous décidez : aligner la
 * collection sur ce que vous avez compté — les manques sortent alors comme
 * pertes, traçables et annulables — ou laisser les écarts ouverts pour y
 * revenir, auquel cas ils remontent dans les anomalies.
 */

const SCOPES = [
  { key: 'binder', label: 'Le classeur', hint: 'Les cartes rangées dans les pochettes', icon: BookOpen },
  { key: 'extras', label: 'Les supplémentaires', hint: 'Les doubles qui dorment à côté', icon: Layers },
  { key: 'all', label: 'Tout', hint: 'Classeur et doubles ensemble', icon: Scale },
];

export default function InventorySession() {
  const [openId, setOpenId] = useState(null);
  const { data: sessions, isLoading } = useInventorySessions({ limit: 20 });
  const current = sessions?.data?.find((s) => s.status === 'open');

  if (isLoading) return <Spinner className="mx-auto my-10" />;
  if (openId) return <SessionSheet id={openId} onClose={() => setOpenId(null)} />;
  if (current) return <SessionSheet id={current._id} onClose={() => setOpenId(null)} />;

  return <Launcher sessions={sessions?.data ?? []} onOpen={setOpenId} />;
}

/* ------------------------------------------------------------- ouverture */

function Launcher({ sessions, onOpen }) {
  const toast = useToast();
  const { openSession } = useCollectionMutations();
  const { data: seriesData } = useTrackedSeries();
  const series = seriesData?.data ?? [];
  const [scope, setScope] = useState('binder');
  const [seriesId, setSeriesId] = useState('');

  const start = async () => {
    try {
      const created = await openSession.mutateAsync({ scope, seriesId: seriesId || undefined });
      toast.success(`Pointage ouvert : ${created.lines.length} cartes à vérifier`);
      onOpen(created._id);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const closed = sessions.filter((s) => s.status !== 'open');

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-5">
        <h2 className="text-lg font-semibold">Commencer un pointage</h2>
        <p className="mt-1 text-sm text-slate-400">
          Prenez vos vraies cartes, comptez-les, et l'application vous dira où elle se trompe — ou
          où il en manque.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {SCOPES.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setScope(s.key)}
              className={`rounded-2xl border p-4 text-left transition ${
                scope === s.key
                  ? 'border-amber-400/60 bg-amber-400/10'
                  : 'border-[var(--line)] hover:border-[var(--line-strong)]'
              }`}
            >
              <s.icon className={`size-5 ${scope === s.key ? 'text-amber-300' : 'text-slate-400'}`} />
              <div className="mt-2 font-semibold text-slate-100">{s.label}</div>
              <div className="text-xs text-slate-400">{s.hint}</div>
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Série" hint="Obligatoire au-delà de 2 000 cartes">
            <Select value={seriesId} onChange={(e) => setSeriesId(e.target.value)}>
              <option value="">Toutes les séries</option>
              {series.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
            </Select>
          </Field>
          <div className="flex items-end">
            <Button onClick={start} disabled={openSession.isPending} className="w-full sm:w-auto">
              <ClipboardCheck className="size-4" />
              {openSession.isPending ? 'Préparation…' : 'Ouvrir le pointage'}
            </Button>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-300">
          <History className="size-4" /> Pointages précédents
        </h2>
        {closed.length ? (
          <ul className="space-y-2">
            {closed.map((s) => (
              <li key={s._id} className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-slate-100">{s.seriesName}</div>
                    <div className="text-xs text-slate-400">
                      {SCOPES.find((x) => x.key === s.scope)?.label ?? s.scope} · {dateLong(s.closedAt ?? s.startedAt)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {s.status === 'abandoned' ? <Badge tone="neutral">abandonné</Badge> : null}
                    {s.result?.conformes ? <Badge tone="success">{s.result.conformes} conformes</Badge> : null}
                    {s.result?.manquants ? <Badge tone="danger">{s.result.manquants} manques</Badge> : null}
                    {s.result?.surplus ? <Badge tone="amber">{s.result.surplus} surplus</Badge> : null}
                    {s.result?.unresolved ? <Badge tone="danger">{s.result.unresolved} à trancher</Badge> : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={ClipboardCheck} title="Aucun pointage pour l'instant">
            Le premier pointage est le plus long : les suivants ne portent que sur ce qui a bougé.
          </EmptyState>
        )}
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- pointage */

function SessionSheet({ id, onClose }) {
  const toast = useToast();
  const { data: session, isLoading } = useInventorySession(id);
  const { countLine, confirmRest, closeSession, abandonSession } = useCollectionMutations();
  const [closing, setClosing] = useState(false);
  const [filter, setFilter] = useState('tout');

  const lines = session?.lines ?? [];
  const stats = useMemo(() => {
    const pointees = lines.filter((l) => l.counted !== null && l.counted !== undefined);
    const ecarts = pointees.filter((l) => l.counted !== l.expected);
    return {
      total: lines.length,
      pointees: pointees.length,
      ecarts: ecarts.length,
      manques: ecarts.filter((l) => l.counted < l.expected).reduce((n, l) => n + (l.expected - l.counted), 0),
      surplus: ecarts.filter((l) => l.counted > l.expected).reduce((n, l) => n + (l.counted - l.expected), 0),
      attendu: lines.reduce((n, l) => n + l.expected, 0),
      compte: pointees.reduce((n, l) => n + l.counted, 0),
    };
  }, [lines]);

  const visible = useMemo(() => {
    if (filter === 'restantes') return lines.filter((l) => l.counted === null || l.counted === undefined);
    if (filter === 'ecarts') return lines.filter((l) => l.counted !== null && l.counted !== undefined && l.counted !== l.expected);
    return lines;
  }, [lines, filter]);

  if (isLoading || !session) return <Spinner className="mx-auto my-10" />;

  if (session.status !== 'open') {
    return (
      <EmptyState icon={CheckCheck} title="Ce pointage est clôturé" action={
        <Button onClick={onClose}>Revenir</Button>
      }>
        {session.result
          ? `${session.result.conformes} ligne(s) conformes, ${session.result.manquants} manque(s), ${session.result.surplus} surplus.`
          : null}
      </EmptyState>
    );
  }

  const setCount = (line, value) => {
    const counted = value === '' ? null : Math.max(0, Math.min(999, Number(value)));
    countLine.mutate({ id: session._id, lineId: line._id, counted });
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-amber-400/30 bg-amber-400/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-100">
              Pointage en cours — {session.seriesName}
            </h2>
            <p className="text-sm text-slate-400">
              {SCOPES.find((s) => s.key === session.scope)?.hint} · ouvert le {dateLong(session.startedAt)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm"
              onClick={() => confirmRest.mutateAsync({ id: session._id })
                .then(() => toast.success('Lignes restantes confirmées conformes'))}
              disabled={confirmRest.isPending || stats.pointees === stats.total}
            >
              <CheckCheck className="size-4" /> Tout le reste est conforme
            </Button>
            <Button size="sm" onClick={() => setClosing(true)} disabled={!stats.pointees}>
              <Check className="size-4" /> Clôturer
            </Button>
          </div>
        </div>
        <div className="mt-4">
          <ProgressBar value={stats.total ? (stats.pointees / stats.total) * 100 : 0} />
          <div className="mt-2 text-xs text-slate-400">
            {count(stats.pointees)} / {count(stats.total)} lignes pointées ·
            {' '}{count(stats.compte)} exemplaires comptés sur {count(stats.attendu)} attendus
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Lignes conformes" value={count(stats.pointees - stats.ecarts)} tone="success" />
        <Stat label="Écarts constatés" value={count(stats.ecarts)} tone={stats.ecarts ? 'danger' : 'neutral'} />
        <Stat label="Exemplaires manquants" value={count(stats.manques)} tone={stats.manques ? 'danger' : 'neutral'} />
        <Stat label="Exemplaires en trop" value={count(stats.surplus)} tone={stats.surplus ? 'amber' : 'neutral'} />
      </div>

      <div className="flex flex-wrap gap-2">
        {[['tout', 'Toutes les lignes'], ['restantes', 'Restantes'], ['ecarts', 'Écarts']].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-full border px-3 py-1.5 text-sm transition ${
              filter === key ? 'border-amber-400/60 bg-amber-400/10 text-amber-200' : 'border-[var(--line)] text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
        <Button variant="ghost" size="sm" className="ml-auto"
          onClick={() => abandonSession.mutateAsync({ id: session._id })
            .then(() => { toast.info('Pointage abandonné — rien n\'a été modifié'); onClose(); })}
        >
          <X className="size-4" /> Abandonner
        </Button>
      </div>

      <ul className="divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)]">
        {visible.map((line) => {
          const counted = line.counted;
          const gap = counted === null || counted === undefined ? null : counted - line.expected;
          return (
            <li key={line._id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-slate-100">
                  <span className="text-slate-500">{line.number}</span> {line.name}
                </div>
                <div className="text-xs text-slate-500">
                  attendu {line.expected} · {money(line.priceEur)}
                </div>
              </div>

              {gap === null ? null : gap === 0 ? (
                <Badge tone="success">conforme</Badge>
              ) : (
                <Badge tone={gap < 0 ? 'danger' : 'amber'}>
                  {gap < 0 ? `${-gap} manquant${-gap > 1 ? 's' : ''}` : `${gap} en trop`}
                </Badge>
              )}

              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" aria-label="Un de moins"
                  onClick={() => setCount(line, Math.max(0, (counted ?? line.expected) - 1))}>
                  <Minus className="size-3.5" />
                </Button>
                <input
                  type="number" min="0" max="999" inputMode="numeric"
                  value={counted ?? ''}
                  placeholder="—"
                  onChange={(e) => setCount(line, e.target.value)}
                  className="w-16 rounded-lg border border-[var(--line)] bg-slate-900/60 px-2 py-1.5 text-center text-sm"
                />
                <Button variant="ghost" size="sm" aria-label="Un de plus"
                  onClick={() => setCount(line, (counted ?? line.expected) + 1)}>
                  <Plus className="size-3.5" />
                </Button>
                <Button variant="ghost" size="sm" aria-label="Conforme"
                  onClick={() => setCount(line, line.expected)}>
                  <Check className="size-3.5" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <CloseDialog
        open={closing}
        stats={stats}
        pending={closeSession.isPending}
        onCancel={() => setClosing(false)}
        onConfirm={async (apply) => {
          try {
            const res = await closeSession.mutateAsync({ id: session._id, apply });
            toast.success(apply
              ? `Pointage clôturé : ${res.ajustees} ligne(s) régularisée(s)`
              : `Pointage clôturé : ${res.unresolved} écart(s) laissé(s) ouverts`);
            setClosing(false);
            onClose();
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />
    </div>
  );
}

/** Confirmation de clôture : aligner la collection, ou garder les écarts ouverts. */
function CloseDialog({ open, stats, pending, onCancel, onConfirm }) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title="Clôturer le pointage"
      subtitle={`${stats.ecarts} écart(s) sur ${stats.pointees} ligne(s) pointée(s)`}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>Revenir</Button>
          <Button variant="ghost" onClick={() => onConfirm(false)} disabled={pending}>
            Laisser les écarts ouverts
          </Button>
          <Button onClick={() => onConfirm(true)} disabled={pending}>
            <RotateCcw className="size-4" />
            {pending ? 'Enregistrement…' : 'Aligner la collection'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <Stat label="Exemplaires manquants" value={count(stats.manques)} tone={stats.manques ? 'danger' : 'neutral'} />
          <Stat label="Exemplaires en trop" value={count(stats.surplus)} tone={stats.surplus ? 'amber' : 'neutral'} />
        </div>
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-4 text-slate-300">
          <p className="font-semibold text-slate-100">Aligner la collection</p>
          <p className="mt-1 text-slate-400">
            La collection prend la valeur comptée. Les {count(stats.manques)} exemplaire(s) manquant(s)
            sortent comme <strong className="text-slate-200">pertes</strong> : vous les retrouverez dans
            les mouvements, et chaque perte reste annulable.
          </p>
        </div>
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-4 text-slate-300">
          <p className="font-semibold text-slate-100">Laisser les écarts ouverts</p>
          <p className="mt-1 text-slate-400">
            Rien ne change dans la collection. Les écarts remontent dans les anomalies, à trancher
            quand vous aurez cherché la carte.
          </p>
        </div>
      </div>
    </Modal>
  );
}
