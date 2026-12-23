import { col } from '../../../core/database/collections.js';
import { itemLookup } from '../../cards/domain/itemLookup.js';
import { parseLevel } from '../domain/levels.js';
import { loadVisibleSeries } from './loadSeries.js';

/**
 * Compteurs d'une série : un par onglet de filtre, plus les mesures de
 * possession. `duplicates` compte des cartes (ce que la liste affiche) ;
 * `duplicatedCopies` compte leurs exemplaires (ce que les totaux affichent).
 */
export async function countSeriesCards({ user, query, params }) {
  const series = await loadVisibleSeries(params.id, user, { projection: { _id: 1, ownerId: 1, status: 1 } });
  const seriesId = series._id;
  const level = parseLevel(query.level);

  const [row] = await col.cards().aggregate([
    { $match: { seriesId } },
    itemLookup(user._id, { quantity: 1, tags: 1, favoriteIds: 1 }),
    { $addFields: { item: { $first: '$item' }, qty: { $ifNull: [{ $first: '$item.quantity' }, 0] } } },
    // Exemplaires restants à partir du niveau demandé : au niveau 2, une carte
    // détenue 2 fois en garnit l'emplacement, une carte détenue 1 fois non.
    { $addFields: { lqty: level > 1 ? { $max: [0, { $subtract: ['$qty', level - 1] }] } : '$qty' } },
    {
      $group: {
        _id: null,
        all: { $sum: 1 },
        owned: { $sum: { $cond: [{ $gt: ['$lqty', 0] }, 1, 0] } },
        missing: { $sum: { $cond: [{ $gt: ['$lqty', 0] }, 0, 1] } },
        duplicates: { $sum: { $cond: [{ $gt: ['$lqty', 1] }, 1, 0] } },
        singles: { $sum: { $cond: [{ $eq: ['$lqty', 1] }, 1, 0] } },
        copies: { $sum: '$lqty' },
        duplicatedCopies: { $sum: { $cond: [{ $gt: ['$lqty', 1] }, '$lqty', 0] } },
        favorites: { $sum: { $cond: [{ $gt: [{ $size: { $ifNull: ['$item.favoriteIds', []] } }, 0] }, 1, 0] } },
        tagged: { $sum: { $cond: [{ $gt: [{ $size: { $ifNull: ['$item.tags', []] } }, 0] }, 1, 0] } },
      },
    },
  ]).toArray();

  return {
    ...(row ?? {
      all: 0, owned: 0, missing: 0, duplicates: 0, singles: 0,
      copies: 0, duplicatedCopies: 0, favorites: 0, tagged: 0,
    }),
    level,
  };
}
