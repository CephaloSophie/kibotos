import { col } from '../../../core/database/collections.js';

/** Ajoute à chaque série un échantillon de ses cartes, état de possession inclus. */
export async function attachPreview(seriesList, limit, userId) {
  const ids = seriesList.map((s) => s._id);
  const rows = await col.cards().aggregate([
    { $match: { seriesId: { $in: ids } } },
    { $sort: { seriesId: 1, index: 1 } },
    {
      $group: {
        _id: '$seriesId',
        cards: {
          $push: {
            _id: '$_id', index: '$index', number: '$number', name: '$name',
            image: '$image', remoteImage: '$remoteImage', priceEur: '$priceEur',
          },
        },
      },
    },
    { $project: { cards: { $slice: ['$cards', limit] } } },
  ], { allowDiskUse: true }).toArray();

  const byseries = new Map(rows.map((r) => [String(r._id), r.cards]));
  const cardIds = rows.flatMap((r) => r.cards.map((c) => c._id));

  const owned = cardIds.length
    ? await col.items().find({ userId, cardId: { $in: cardIds } }, { projection: { cardId: 1, quantity: 1 } }).toArray()
    : [];
  const qtyById = new Map(owned.map((o) => [String(o.cardId), o.quantity]));

  return seriesList.map((s) => ({
    ...s,
    preview: (byseries.get(String(s._id)) ?? []).map((c) => ({
      ...c,
      quantity: qtyById.get(String(c._id)) ?? 0,
    })),
  }));
}
