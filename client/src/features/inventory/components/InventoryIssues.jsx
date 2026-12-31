import { AlertTriangle, Info, ShieldCheck, TriangleAlert } from 'lucide-react';
import { count } from '../../../shared/format/numbers.js';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { SkeletonGrid } from '../../../shared/ui/SkeletonGrid.jsx';
import { Stat } from '../../../shared/ui/Stat.jsx';
import { useInventoryIssues } from '../inventoryQueries.js';

const SEVERITY = {
  erreur: { tone: 'danger', icon: AlertTriangle, label: 'À corriger' },
  attention: { tone: 'amber', icon: TriangleAlert, label: 'À regarder' },
  info: { tone: 'neutral', icon: Info, label: 'Pour information' },
};

export function InventoryIssues() {
  const { data, isLoading } = useInventoryIssues();
  if (isLoading || !data) return <SkeletonGrid n={4} />;

  if (!data.issues.length) {
    return (
      <EmptyState icon={ShieldCheck} title="Aucune anomalie">
        L'application et vos compteurs sont cohérents. Un pointage reste le seul moyen
        de vérifier les vraies cartes.
      </EmptyState>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="À corriger" value={count(data.totals.erreurs)} tone="danger" icon={AlertTriangle} />
        <Stat label="À regarder" value={count(data.totals.attentions)} tone="amber" icon={TriangleAlert} />
        <Stat label="Pour information" value={count(data.totals.infos)} icon={Info} />
      </div>

      {data.issues.map((issue) => {
        const sev = SEVERITY[issue.severity] ?? SEVERITY.info;
        return (
          <section key={issue.kind} className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <sev.icon className={`mt-0.5 size-5 ${issue.severity === 'erreur' ? 'text-rose-400' : issue.severity === 'attention' ? 'text-amber-400' : 'text-slate-400'}`} />
                <div>
                  <h3 className="font-semibold text-slate-100">{issue.label}</h3>
                  <p className="mt-1 text-sm text-slate-400">{issue.detail}</p>
                </div>
              </div>
              <Badge tone={sev.tone}>{count(issue.count)}</Badge>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
              {issue.cards.slice(0, 24).map((c, i) => (
                <li key={`${c.cardId ?? c.name}-${i}`}
                  className="rounded-lg border border-[var(--line)] px-2 py-1 text-xs text-slate-300">
                  <span className="text-slate-500">{c.number}</span> {c.name}
                  {c.expected !== undefined ? (
                    <span className="ml-1 text-amber-300">compté {c.quantity} · attendu {c.expected}</span>
                  ) : null}
                </li>
              ))}
              {issue.count > 24 ? (
                <li className="px-2 py-1 text-xs text-slate-500">et {count(issue.count - 24)} de plus…</li>
              ) : null}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
