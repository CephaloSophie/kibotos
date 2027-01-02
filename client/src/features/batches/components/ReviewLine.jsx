import { useState } from 'react';
import { Check, Layers, Minus, Plus, Repeat2, Trash2 } from 'lucide-react';
import { plural } from '../../../shared/format/numbers.js';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { CardVisual } from '../../cards/components/CardVisual.jsx';
import { collectionApi } from '../../collection/collectionApi.js';
import { useBatchMutations } from '../batchMutations.js';

export function ReviewLine({ line, seriesId, onChanged }) {
  const toast = useToast();
  const { updateLine, removeLine } = useBatchMutations();
  const [replacing, setReplacing] = useState(false);
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);

  const setQuantity = async (quantity) => {
    if (quantity < 1) return;
    await updateLine.mutateAsync({ batchId: line.batchId, lineId: line._id, quantity });
    onChanged?.();
  };

  const replace = async () => {
    if (!ref.trim()) return;
    setBusy(true);
    try {
      const res = await collectionApi.resolve(ref.trim(), seriesId);
      const card = res.card ?? res.cards?.[0];
      if (!card) throw new Error('Carte introuvable');
      await updateLine.mutateAsync({ batchId: line.batchId, lineId: line._id, cardId: card._id });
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

  const remove = async () => {
    await removeLine.mutateAsync({ batchId: line.batchId, lineId: line._id });
    toast.info(`${line.card.number} retirée du lot`);
    onChanged?.();
  };

  return (
    <li className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-3">
      <div className="flex items-start gap-3">
        <div className="w-14 shrink-0 overflow-hidden rounded-lg border border-[var(--line)]">
          <CardVisual card={line.card} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="tabular text-[0.74rem] font-semibold text-accent">{line.card.number}</span>
            <span className="truncate text-[0.88rem] font-medium">{line.card.name}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge tone="volt"><Layers className="size-2.5" />+{line.quantity} ajouté{plural(line.quantity)}</Badge>
            {line.currentQuantity !== undefined && (
              <Badge tone="neutral">en collection ×{line.currentQuantity}</Badge>
            )}
            {line.version && <Badge tone="volt">{line.version}</Badge>}
            {line.wasNew ? <Badge tone="mint">nouvelle</Badge> : <Badge tone="neutral">doublon</Badge>}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-0.5 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-0.5">
              <button
                type="button" onClick={() => setQuantity(line.quantity - 1)}
                disabled={line.quantity <= 1}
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
            </div>

            <Button size="xs" variant="ghost" onClick={() => setReplacing((v) => !v)}>
              <Repeat2 className="size-3.5" /> Remplacer
            </Button>
            <Button size="xs" variant="ghost" className="hover:text-rose" onClick={remove}>
              <Trash2 className="size-3.5" /> Retirer
            </Button>
          </div>

          {replacing && (
            <div className="mt-2.5 flex items-center gap-2 anim-rise">
              <Input
                autoFocus
                value={ref}
                onChange={(e) => setRef(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); replace(); } }}
                placeholder="Nouvelle référence, ex. 72/103"
                className="h-9 text-[0.84rem]"
              />
              <Button size="sm" variant="primary" loading={busy} onClick={replace}>
                <Check className="size-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
