import { useState } from 'react';
import { Check, CheckCheck, X } from 'lucide-react';
import { dateLong } from '../../../shared/format/dates.js';
import { count } from '../../../shared/format/numbers.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { ProgressBar } from '../../../shared/ui/ProgressBar.jsx';
import { Spinner } from '../../../shared/ui/Spinner.jsx';
import { Stat } from '../../../shared/ui/Stat.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { LINE_FILTERS, sessionStats } from '../domain/sessionLines.js';
import { SCOPES } from '../domain/sessionScopes.js';
import { useInventoryMutations } from '../inventoryMutations.js';
import { useInventorySession } from '../inventoryQueries.js';
import { CloseSessionDialog } from './CloseSessionDialog.jsx';
import { SessionLine } from './SessionLine.jsx';

export function SessionSheet({ id, onClose }) {
  const toast = useToast();
  const { data: session, isLoading } = useInventorySession(id);
  const { countLine, confirmRest, closeSession, abandonSession } = useInventoryMutations();
  const [closing, setClosing] = useState(false);
  const [filter, setFilter] = useState('tout');

  const lines = session?.lines ?? [];
  const stats = sessionStats(lines);
  const visible = LINE_FILTERS[filter](lines);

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
        {visible.map((line) => <SessionLine key={line._id} line={line} onCount={(value) => setCount(line, value)} />)}
      </ul>

      <CloseSessionDialog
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
