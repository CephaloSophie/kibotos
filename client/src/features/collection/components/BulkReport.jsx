import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { count } from '../../../shared/format/numbers.js';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { cx } from '../../../shared/ui/cx.js';

/** Ce qu'une saisie en masse a enregistré, et les références qu'elle n'a pas reconnues. */
export function BulkReport({ report }) {
  return (
    <div className={cx(
      'mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border px-4 py-3 text-[0.84rem]',
      report.unknown?.length
        ? 'border-volt-400/40 bg-volt-400/[0.07]'
        : 'border-mint-500/40 bg-mint-500/[0.07]',
    )}>
      {report.unknown?.length
        ? <AlertTriangle className="size-4 shrink-0 text-accent" />
        : <CheckCircle2 className="size-4 shrink-0 text-mint" />}
      <span className="tabular">
        <strong>{count(report.added)}</strong> carte(s), <strong>{count(report.copies)}</strong> exemplaire(s)
        {report.mode === 'replace' ? ' rechargés' : ' enregistrés'}
      </span>
      {report.unknown?.length > 0 && (
        <span className="text-muted">
          Introuvables : {report.unknown.slice(0, 12).join(', ')}
          {report.unknown.length > 12 && ` … (+${report.unknown.length - 12})`}
        </span>
      )}
      <Badge tone="neutral">annulable depuis l'historique</Badge>
    </div>
  );
}
