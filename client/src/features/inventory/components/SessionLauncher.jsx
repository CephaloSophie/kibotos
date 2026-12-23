import { useState } from 'react';
import { ClipboardCheck, History } from 'lucide-react';
import { dateLong } from '../../../shared/format/dates.js';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { Field } from '../../../shared/ui/Field.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { useTrackedSeries } from '../../series/seriesQueries.js';
import { SCOPES } from '../domain/sessionScopes.js';
import { useInventoryMutations } from '../inventoryMutations.js';

export function SessionLauncher({ sessions, onOpen }) {
  const toast = useToast();
  const { openSession } = useInventoryMutations();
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
