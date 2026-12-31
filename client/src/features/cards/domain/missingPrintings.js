/** « Reverse » : la carte est là, mais pas tous les tirages que l'objectif demande ; sinon null. */
export function missingPrintings(card) {
  const list = (card?.quantity ?? 0) > 0 ? card.goalMissing ?? [] : [];
  return list.length ? list.join(', ') : null;
}
