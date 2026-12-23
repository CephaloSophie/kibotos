import { col } from '../../../core/database/collections.js';
import { seeThroughPosition } from '../domain/binderLayout.js';

const GHOST_FIELDS = { name: 1, number: 1, index: 1, image: 1, remoteImage: 1, rarity: 1, priceEur: 1 };

/** Pour chaque pochette vide des pages ouvertes, la position qu'on voit au travers. */
function emptySlotsSeen(pages, visible, contentOf, layout) {
  const seenBy = new Map(); // position vue → pochettes qui la laissent voir
  for (const page of visible) {
    contentOf(page).forEach((card, slot) => {
      if (!card || (card.levelQty ?? 0) > 0) return; // au-delà de la série, ou pochette garnie
      const seen = seeThroughPosition(page, slot, layout, pages.ownedAt, pages.total, pages.count);
      if (!seen) return;
      seenBy.set(seen.pos, [...(seenBy.get(seen.pos) ?? []), { page, slot, depth: seen.depth }]);
    });
  }
  return seenBy;
}

/**
 * Classeur transparent : chaque pochette vide laisse voir la première carte
 * possédée qui occupe la même pochette, en traversant les feuilles.
 *
 * @returns {Map<string, object>} clé `page:pochette`
 */
export async function binderGhosts({ pages, visible, contentOf, layout, quantityOf }) {
  const seenBy = emptySlotsSeen(pages, visible, contentOf, layout);
  const ghosts = new Map();
  if (!seenBy.size) return ghosts;

  const ids = [...seenBy.keys()].map((position) => pages.cards[position]._id);
  const cards = await col.cards().find({ _id: { $in: ids } }, { projection: GHOST_FIELDS }).toArray();
  const cardById = new Map(cards.map((card) => [String(card._id), card]));

  for (const [position, slots] of seenBy) {
    const { cardId, page, slot } = pages.locate(position);
    const card = cardById.get(String(cardId));
    if (!card) continue;
    for (const target of slots) {
      ghosts.set(`${target.page}:${target.slot}`, {
        card,
        page,
        slot,
        quantity: quantityOf(cardId),
        depth: target.depth,
        // Profondeur impaire : on voit le dos de la carte, pas son illustration.
        face: target.depth % 2 === 1 ? 'back' : 'front',
      });
    }
  }
  return ghosts;
}
