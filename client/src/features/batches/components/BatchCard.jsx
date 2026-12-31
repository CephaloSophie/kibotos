import { ChevronDown, Layers, Undo2 } from 'lucide-react';
import { dateLong } from '../../../shared/format/dates.js';
import { count, money, plural } from '../../../shared/format/numbers.js';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { CardVisual } from '../../cards/components/CardVisual.jsx';
import { useBatchMutations } from '../batchMutations.js';
import { useBatch } from '../batchQueries.js';
import { HistoryLine } from './HistoryLine.jsx';

export function BatchCard({ batch, expanded, onToggle }) {
  const toast = useToast();
  const { data: full, refetch } = useBatch(expanded ? batch._id : null);
  const { cancelBatch } = useBatchMutations();
  const lines = full?.lines ?? batch.lines;

  return (
    <li className={cx('surface overflow-hidden rounded-2xl transition-shadow', expanded && 'shadow-lift')}>
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-3 p-4 text-left"
        aria-expanded={expanded}
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--surface-3)]">
          <Layers className="size-5 text-accent" />
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-[0.92rem] font-semibold">
              {batch.totals.lines} carte{plural(batch.totals.lines)}
            </span>
            <Badge tone="volt">{count(batch.totals.copies)} ex.</Badge>
            {batch.totals.newCards > 0 && <Badge tone="mint">{batch.totals.newCards} nouvelle{plural(batch.totals.newCards)}</Badge>}
            <span className="tabular text-[0.82rem] font-semibold text-aqua">{money(batch.totals.valueEur)}</span>
          </span>
          <span className="tabular mt-0.5 block text-[0.74rem] text-faint">{dateLong(batch.createdAt)}</span>
        </span>

        <span className="hidden shrink-0 gap-1 sm:flex">
          {batch.lines.slice(0, 5).map((l) => (
            <span key={l._id} className="w-7 overflow-hidden rounded-md border border-[var(--line)]">
              <CardVisual card={l.card} />
            </span>
          ))}
        </span>

        <ChevronDown className={cx('size-4 shrink-0 text-[var(--text-3)] transition-transform', expanded && 'rotate-180')} />
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-[var(--line)] p-4 anim-rise">
          <ul className="space-y-2.5">
            {lines.map((l) => (
              <HistoryLine key={l._id} batchId={batch._id} line={l} onChanged={refetch} />
            ))}
          </ul>

          <div className="flex items-center justify-between gap-2 pt-1">
            <p className="text-[0.74rem] text-faint">
              Retirer une ligne reprend les exemplaires correspondants dans la collection.
            </p>
            <Button
              variant="danger" size="sm"
              onClick={async () => {
                if (!window.confirm('Annuler tout ce lot ? Les exemplaires ajoutés seront retirés de la collection.')) return;
                await cancelBatch.mutateAsync({ batchId: batch._id });
                toast.info('Lot annulé');
              }}
            >
              <Undo2 className="size-4" /> Annuler le lot
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
