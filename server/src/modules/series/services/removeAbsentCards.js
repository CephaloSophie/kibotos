import { col } from '../../../core/database/collections.js';

/**
 * Import « remplacer » : les cartes absentes du fichier sortent du catalogue,
 * sauf celles qu'un collectionneur possède — on ne casse pas une collection.
 *
 * @returns {Promise<number>} combien ont été gardées parce que possédées
 */
export async function removeAbsentCards(seriesId, cards) {
  const wanted = [...new Set(cards.map((card) => card.index))];
  const absent = await col.cards().find({ seriesId, index: { $nin: wanted } }, { projection: { _id: 1 } }).toArray();
  if (!absent.length) return 0;
  const owned = new Set((await col.items().distinct('cardId', { cardId: { $in: absent.map((card) => card._id) } })).map(String));
  const removable = absent.filter((card) => !owned.has(String(card._id))).map((card) => card._id);
  if (removable.length) await col.cards().deleteMany({ _id: { $in: removable } });
  return owned.size;
}
