import { col } from '../../../core/database/collections.js';
import { canSeeCard } from '../../series/domain/visibility.js';

const byId = (rows, key = '_id') => new Map(rows.map((row) => [String(row[key]), row]));
const unique = (ids) => [...new Map(ids.map((id) => [String(id), id])).values()];

/** Tout ce que les règles d'anomalie comparent, lu en une fois. */
export async function loadInventoryState(user) {
  const userId = user._id;
  const [items, userSeries, unresolvedSessions, losses] = await Promise.all([
    col.items().find({ userId }, {
      projection: { cardId: 1, seriesId: 1, quantity: 1, copies: 1, card: 1, setNumber: 1 },
    }).toArray(),
    // Ce que le collectionneur dit de ses séries : suivi, nombre de fois.
    col.userSeries().find({ userId }, { projection: { seriesId: 1, name: 1, tracked: 1, runs: 1, stats: 1 } }).toArray(),
    col.inventories().find(
      { userId, status: 'closed', 'result.unresolved': { $gt: 0 } },
      { projection: { seriesName: 1, closedAt: 1, lines: 1 } },
    ).sort({ closedAt: -1 }).limit(20).toArray(),
    col.movements().find({ userId, kind: 'loss', cancelled: { $ne: true } }, { projection: { out: 1, at: 1 } })
      .sort({ at: -1 }).limit(50).toArray(),
  ]);

  const [cards, series] = await Promise.all([
    col.cards().find({ _id: { $in: items.map((item) => item.cardId) } }, {
      projection: { priceEur: 1, seriesId: 1, ownerId: 1, published: 1 },
    }).toArray(),
    // Les séries qui existent encore.
    col.series().find({ _id: { $in: unique(items.map((item) => item.seriesId)) } }, { projection: { _id: 1 } }).toArray(),
  ]);

  return {
    items,
    userSeries,
    unresolvedSessions,
    losses,
    cardById: byId(cards.filter((card) => canSeeCard(card, user))),
    seriesIds: new Set(series.map((s) => String(s._id))),
    userSeriesById: byId(userSeries, 'seriesId'),
  };
}
