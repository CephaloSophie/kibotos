import { useState } from 'react';
import { Minus, Plus, Repeat2, Trash2 } from 'lucide-react';
import { dateShort } from '../../../shared/format/dates.js';
import { money } from '../../../shared/format/numbers.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { CardVisual } from '../../cards/components/CardVisual.jsx';
import { collectionApi } from '../../collection/collectionApi.js';
import { useBatchMutations } from '../batchMutations.js';

export function HistoryLine({ batchId, line, onChanged }) {
  const toast = useToast();
  const { updateLine, removeLine } = useBatchMutations();
  const [replacing, setReplacing] = useState(false);
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);

  const setQuantity = async (quantity) => {
    if (quantity < 1) return;
    await updateLine.mutateAsync({ batchId, lineId: line._id, quantity });
    onChanged?.();
  };

  const replace = async () => {
    if (!ref.trim()) return;
    setBusy(true);
    try {
      const res = await collectionApi.resolve(ref.trim(), String(line.seriesId));
      const card = res.card ?? res.cards?.[0];
      if (!card) throw new Error('Carte introuvable');
      await updateLine.mutateAsync({ batchId, lineId: line._id, cardId: card._id });
      toast.success(`Remplacée par ${card.number} — ${card.name}`);
      setReplacing(false);
      setRef('');
      onChanged?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/50 p-2.5">
      <div className="flex items-center gap-3">
        <span className="w-10 shrink-0 overflow-hidden rounded-lg border border-[var(--line)]">
          <CardVisual card={line.card} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="tabular text-[0.72rem] font-semibold text-accent">{line.card.number}</span>
            <span className="truncate text-[0.84rem] font-medium">{line.card.name}</span>
          </span>
          <span className="tabular mt-0.5 block text-[0.72rem] text-faint">
            {dateShort(line.acquiredAt)} · {money(line.card.priceEur)}
            {line.version && ` · ${line.version}`}
            {line.currentQuantity !== undefined && ` · en collection ×${line.currentQuantity}`}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-0.5 rounded-lg border border-[var(--line)] bg-[var(--surface-1)] p-0.5">
          <button
            type="button" onClick={() => setQuantity(line.quantity - 1)} disabled={line.quantity <= 1}
            className="grid size-7 pointer-coarse:size-10 place-items-center rounded-md text-[var(--text-2)] hover:bg-[var(--surface-3)] disabled:opacity-40"
            aria-label="Diminuer"
          >
            <Minus className="size-3" />
          </button>
          <span className="tabular w-6 text-center text-[0.8rem] font-semibold">{line.quantity}</span>
          <button
            type="button" onClick={() => setQuantity(line.quantity + 1)}
            className="grid size-7 pointer-coarse:size-10 place-items-center rounded-md text-accent hover:bg-volt-400/20"
            aria-label="Augmenter"
          >
            <Plus className="size-3" />
          </button>
        </span>

        <Button variant="ghost" size="iconSm" title="Remplacer la carte" onClick={() => setReplacing((v) => !v)}>
          <Repeat2 className="size-3.5" />
        </Button>
        <Button
          variant="ghost" size="iconSm" className="hover:text-rose" title="Retirer du lot"
          onClick={async () => {
            await removeLine.mutateAsync({ batchId, lineId: line._id });
            toast.info(`${line.card.number} retirée`);
            onChanged?.();
          }}
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>

      {replacing && (
        <div className="mt-2.5 flex items-center gap-2 anim-rise">
          <Input
            autoFocus value={ref}
            onChange={(e) => setRef(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); replace(); } }}
            placeholder="Nouvelle référence, ex. 72/103"
            className="h-9 text-[0.84rem]"
          />
          <Button size="sm" variant="primary" loading={busy} onClick={replace}>Remplacer</Button>
        </div>
      )}
    </li>
  );
}
