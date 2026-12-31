import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { useCopyMutations } from '../copyMutations.js';

/** Les boutons + et − d'une carte : un exemplaire de plus ou de moins, dit en un message. */
export function useQuantitySteps() {
  const toast = useToast();
  const { increment } = useCopyMutations();

  const addCopy = async (card) => {
    await increment.mutateAsync({ cardId: card._id, delta: 1 });
    toast.success(`${card.number} — ${card.name} ×${(card.quantity ?? 0) + 1}`);
  };

  const removeCopy = async (card) => {
    const left = Math.max(0, (card.quantity ?? 0) - 1);
    await increment.mutateAsync({ cardId: card._id, delta: -1 });
    toast.info(left ? `${card.number} ×${left}` : `${card.number} retirée de la collection`);
  };

  return { addCopy, removeCopy };
}
