import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { escapeRegex, normalize } from '../../../core/text.js';
import { visibleCardsFilter } from '../../series/domain/visibility.js';

/**
 * Recherche d'une carte dans tout ce que le collectionneur peut voir, par
 * numéro ou par nom.
 *
 * Sert à désigner une carte qu'on ne possède pas encore — celle qu'on reçoit
 * dans un échange, par exemple. Déclarée avant « /:id » pour ne pas être prise
 * pour un identifiant de série.
 */
export async function searchCards({ scope, query }) {
  const { userId, categoryId } = scope;
  const term = String(query.q ?? '').trim();
  if (term.length < 2) return { data: [] };

  const limit = Math.max(1, Math.min(25, Number.parseInt(query.limit, 10) || 10));
  const rx = new RegExp(escapeRegex(term), 'i');
  const filter = {
    $and: [
      visibleCardsFilter(userId),
      { $or: [{ number: rx }, { searchName: new RegExp(escapeRegex(normalize(term)), 'i') }, { name: rx }] },
    ],
  };
  if (categoryId) filter.categoryId = categoryId;
  if (query.seriesId) filter.seriesId = oid(query.seriesId, 'série');

  const cards = await col.cards().find(filter, {
    projection: {
      name: 1, number: 1, index: 1, image: 1, remoteImage: 1, priceEur: 1,
      basePriceEur: 1, rarity: 1, seriesId: 1, setNumber: 1, seriesName: 1, versions: 1,
    },
  }).sort({ setNumber: 1, index: 1 }).limit(limit).toArray();

  const ids = cards.map((c) => c._id);
  const owned = ids.length
    ? await col.items().find({ userId, cardId: { $in: ids } }, { projection: { cardId: 1, quantity: 1 } }).toArray()
    : [];
  const qty = new Map(owned.map((o) => [String(o.cardId), o.quantity]));

  return {
    data: cards.map((c) => ({
      ...c,
      quantity: qty.get(String(c._id)) ?? 0,
      owned: (qty.get(String(c._id)) ?? 0) > 0,
      seriesName: c.seriesName ?? null,
    })),
  };
}
