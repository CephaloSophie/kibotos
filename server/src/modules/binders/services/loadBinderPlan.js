import { col } from '../../../core/database/collections.js';
import { countPrintings } from '../../collection/domain/printings.js';
import { goalCardsMatch } from '../../series/domain/goalQuery.js';
import { pocketEntries } from '../domain/pocketPlan.js';

/** Les tirages qui ont chacun leur pochette : ceux que l'objectif demande, tous ceux de la carte sans objectif. */
function printingsOf(card, goal) {
  if (!goal) return card.versions ?? [];
  const asked = card.goals?.find((g) => g.k === goal)?.v ?? [];
  return (card.versions ?? []).filter((version) => asked.includes(version));
}

/** Ce qui se range dans ce classeur, dans l'ordre des numéros, sans rien dire de ce qu'on possède. */
export async function loadBinderEntries({ seriesId, goal, binder }) {
  const cards = await col.cards().find({ seriesId, ...goalCardsMatch(goal) })
    .project({ index: 1, number: 1, ...(goal || binder.printings ? { versions: 1, goals: 1 } : {}) })
    .sort({ index: 1 }).limit(20000).toArray();
  return { cards, entries: pocketEntries(cards, binder.printings, (card) => printingsOf(card, goal)) };
}

/**
 * La possession de toute la série, pas des seules pages affichées : la carte des
 * pages, le saut vers une manquante et la vue au travers en ont besoin.
 */
export async function loadOwnership(userId, { seriesId, level, goal, cards }) {
  const items = await col.items()
    .find({ userId, seriesId }, { projection: { cardId: 1, quantity: 1, 'copies.version': 1 } }).toArray();
  const held = new Map(items.map((item) => [String(item.cardId), item]));
  const itemOf = (entry) => held.get(String(cards[entry.at]._id));
  const printings = (entry) => countPrintings(itemOf(entry)?.copies, cards[entry.at].versions);

  const ownedAt = (entry) => (entry.version
    ? (printings(entry)[entry.version] ?? 0) > 0
    : (itemOf(entry)?.quantity ?? 0) >= level);
  // Au-delà du premier classeur, un tirage n'est rangé nulle part : la carte compte une fois.
  // Un tirage qui a sa pochette est complet dès qu'on l'a.
  const doneAt = goal && level === 1
    ? (entry) => ownedAt(entry) && (Boolean(entry.version)
      || (cards[entry.at].goals.find((g) => g.k === goal)?.v ?? []).every((version) => printings(entry)[version]))
    : ownedAt;
  /** Ce qu'on tient dans cette pochette : les exemplaires de ce tirage, ou tous. */
  const quantityOf = (entry) => (entry.version ? printings(entry)[entry.version] ?? 0 : itemOf(entry)?.quantity ?? 0);
  return { ownedAt, doneAt, quantityOf };
}
