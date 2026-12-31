import { col } from '../../../core/database/collections.js';

const CARD_FIELDS = {
  name: 1, number: 1, index: 1, rarity: 1, image: 1, remoteImage: 1,
  priceEur: 1, basePriceEur: 1, illustrator: 1,
};

/** La plus chère des cartes qui manquent au périmètre ; null s'il n'a pas de catalogue. */
export async function dearestMissing(match, catalog) {
  if (!catalog) return null;
  const ownedIds = await col.items().distinct('cardId', match);
  const [card] = await col.cards()
    .find({ ...catalog.match, _id: { $nin: ownedIds } }, { projection: CARD_FIELDS })
    .sort({ priceEur: -1, _id: 1 }).limit(1).toArray();
  return card ?? null;
}
