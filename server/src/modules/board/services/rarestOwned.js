import { col } from '../../../core/database/collections.js';
import { ownedCard } from '../domain/ownedCard.js';

const NO_RARITY = 'Sans rareté';

/**
 * « La plus rare » se mesure sur le catalogue : la rareté la moins représentée,
 * donc la plus difficile à trouver — pas la plus chère. À égalité, l'ordre
 * alphabétique tranche, pour montrer la même carte à chaque chargement.
 */
export async function rarestOwned(match, catalog) {
  if (!catalog) return null;
  const scarcity = await col.cards().aggregate([
    { $match: catalog.match },
    { $group: { _id: { $ifNull: ['$rarity', NO_RARITY] }, count: { $sum: 1 } } },
    { $sort: { count: 1, _id: 1 } },
    { $limit: 6 },
  ]).toArray();

  for (const { _id: rarity, count } of scarcity) {
    const [item] = await col.items().find(
      { ...match, 'card.rarity': rarity === NO_RARITY ? null : rarity },
      { projection: { card: 1, quantity: 1, cardId: 1, seriesId: 1, setNumber: 1, lastAcquiredAt: 1, firstAcquiredAt: 1, tags: 1 } },
    ).sort({ 'card.priceEur': -1, _id: 1 }).limit(1).toArray();
    if (item) return { card: ownedCard(item), rarity, catalogCount: count };
  }
  return null;
}
