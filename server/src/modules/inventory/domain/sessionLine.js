import { ObjectId } from 'mongodb';

export const SESSION_SCOPES = ['binder', 'extras', 'all'];

/** Ce qu'on s'attend à compter : les exemplaires en classeur, ceux en plus, ou tous. */
function expectedCopies(quantity, runs, scope) {
  if (scope === 'binder') return Math.min(quantity, runs);
  if (scope === 'extras') return Math.max(0, quantity - runs);
  return quantity;
}

/** Une ligne à compter, pour une carte d'une série faite `runs` fois ; `null` s'il n'y a rien à compter. */
export function sessionLine({ cardId, seriesId, quantity, card }, runs, scope) {
  const expected = expectedCopies(quantity, runs, scope);
  if (expected <= 0) return null;
  return {
    _id: new ObjectId(),
    cardId,
    seriesId,
    number: card?.number ?? '—',
    name: card?.name ?? 'Carte',
    index: card?.index ?? 0,
    image: card?.image ?? null,
    priceEur: card?.priceEur ?? null,
    quantity,
    expected,
    counted: null,
    resolved: false,
  };
}
