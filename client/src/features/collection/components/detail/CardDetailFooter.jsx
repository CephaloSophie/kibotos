import { Minus, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../../../shared/ui/Button.jsx';
import { useToast } from '../../../../shared/ui/ToastProvider.jsx';
import { useCopyMutations } from '../../copyMutations.js';

/** Un exemplaire de plus, un de moins, ou tout retirer. */
export function CardDetailFooter({ card, owned, onClose }) {
  const toast = useToast();
  const { increment, removeCard } = useCopyMutations();
  const step = (delta) => increment.mutateAsync({ cardId: card._id, delta });

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-1">
        <Button
          variant="ghost" size="iconSm" disabled={!owned} onClick={() => step(-1)}
          title="Retirer un exemplaire" className="hover:text-rose"
        >
          <Minus className="size-4" />
        </Button>
        <span className="tabular min-w-12 text-center text-[0.9rem] font-semibold">
          {card.quantity ?? 0} ex.
        </span>
        <Button variant="ghost" size="iconSm" onClick={() => step(1)} title="Ajouter un exemplaire" className="text-accent">
          <Plus className="size-4" />
        </Button>
      </div>

      {owned && (
        <Button
          variant="danger" size="sm"
          onClick={async () => {
            await removeCard.mutateAsync({ cardId: card._id });
            toast.info(`${card.number} retirée de la collection`);
            onClose?.();
          }}
        >
          <Trash2 className="size-4" /> Tout retirer
        </Button>
      )}
    </div>
  );
}
