import { CircleCheck, Pencil } from 'lucide-react';
import { money, plural } from '../../../shared/format/numbers.js';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { ReviewLine } from './ReviewLine.jsx';

/** Le lot enregistré : corriger une quantité, remplacer ou retirer une carte. */
export function BatchReview({ batch, seriesId, onChanged }) {
  const totals = batch?.totals;
  return (
    <div className="space-y-4 px-5 py-5 sm:px-6">
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-mint-500/35 bg-mint-500/10 p-3.5">
        <CircleCheck className="size-5 shrink-0 text-mint" />
        <div className="min-w-0 flex-1 text-[0.85rem]">
          <strong className="font-semibold">Lot enregistré.</strong>{' '}
          <span className="text-muted">
            {totals?.copies} exemplaire{plural(totals?.copies)} ·{' '}
            {totals?.newCards} nouvelle{plural(totals?.newCards)} ·{' '}
            {money(totals?.valueEur)}
          </span>
        </div>
        <Badge tone="neutral"><Pencil className="size-2.5" /> modifiable</Badge>
      </div>

      <ul className="space-y-2.5">
        {(batch?.lines ?? []).map((line) => (
          <ReviewLine key={line._id} line={line} seriesId={seriesId} onChanged={onChanged} />
        ))}
      </ul>

      {batch?.lines?.length === 0 && (
        <p className="py-6 text-center text-[0.85rem] text-muted">
          Toutes les lignes de ce lot ont été retirées.
        </p>
      )}

      <p className="text-[0.76rem] text-faint">
        Ce lot reste consultable depuis « Historique des ajouts ».
      </p>
    </div>
  );
}
