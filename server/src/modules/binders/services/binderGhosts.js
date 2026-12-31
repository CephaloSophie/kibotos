import { col } from '../../../core/database/collections.js';
import { volumeOf } from '../domain/pocketPlan.js';
import { seeThroughPosition } from '../domain/seeThrough.js';

const GHOST_FIELDS = { name: 1, number: 1, index: 1, image: 1, remoteImage: 1, rarity: 1, priceEur: 1 };

/** Pour chaque pochette vide des pages ouvertes, celle qu'on voit au travers. */
function emptySlotsSeen(pages, visible, layout) {
  const seenBy = new Map(); // pochette vue → pochettes qui la laissent voir
  for (const page of visible) {
    const { first, last } = volumeOf(page, pages.volumePages);
    for (let slot = 0; slot < pages.pageSize; slot += 1) {
      if (pages.ownedAt((page - 1) * pages.pageSize + slot)) continue;
      const seen = seeThroughPosition(page, slot, layout, pages.ownedAt, first, last);
      if (seen) seenBy.set(seen.pos, [...(seenBy.get(seen.pos) ?? []), { page, slot, depth: seen.depth }]);
    }
  }
  return seenBy;
}

/**
 * Classeur transparent : chaque pochette vide laisse voir la première carte
 * possédée qui occupe la même pochette, en traversant les feuilles.
 *
 * @returns {Map<string, object>} clé `page:pochette`
 */
export async function binderGhosts({ pages, visible, layout, quantityOf }) {
  const seenBy = emptySlotsSeen(pages, visible, layout);
  const ghosts = new Map();
  if (!seenBy.size) return ghosts;

  const ids = [...seenBy.keys()].map((pocket) => pages.locate(pocket).cardId);
  const cards = await col.cards().find({ _id: { $in: ids } }, { projection: GHOST_FIELDS }).toArray();
  const cardById = new Map(cards.map((card) => [String(card._id), card]));

  for (const [pocket, slots] of seenBy) {
    const { cardId, page, slot } = pages.locate(pocket);
    const card = cardById.get(String(cardId));
    if (!card) continue;
    for (const target of slots) {
      ghosts.set(`${target.page}:${target.slot}`, {
        card,
        page,
        slot,
        quantity: quantityOf(pages.entryAt(pocket)),
        depth: target.depth,
        // Profondeur impaire : on voit le dos de la carte, pas son illustration.
        face: target.depth % 2 === 1 ? 'back' : 'front',
      });
    }
  }
  return ghosts;
}
