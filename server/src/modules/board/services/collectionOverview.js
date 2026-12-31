import { cached, userKey } from '../../../core/cache/statsCache.js';
import { col } from '../../../core/database/collections.js';
import { percent1, round2 } from '../../../core/numbers.js';

const sumOf = (field) => ({ $sum: { $ifNull: [`$${field}`, 0] } });
const COMPLETE = { $and: [{ $gt: ['$totalCards', 0] }, { $eq: ['$stats.missing', 0] }] };

const ALL_SERIES = {
  _id: null,
  series: { $sum: 1 },
  tracked: { $sum: { $cond: ['$tracked', 1, 0] } },
  complete: { $sum: { $cond: [COMPLETE, 1, 0] } },
  cards: sumOf('totalCards'),
  ownedDistinct: sumOf('stats.ownedDistinct'),
  ownedQty: sumOf('stats.ownedQty'),
  singles: sumOf('stats.singles'),
  duplicatedCards: sumOf('stats.duplicatedCards'),
  duplicatedCopies: sumOf('stats.duplicatedCopies'),
  extraCopies: sumOf('stats.extraCopies'),
  duplicatedValueEur: sumOf('stats.duplicatedValueEur'),
  valueEur: sumOf('stats.valueEur'),
  catalogValueEur: sumOf('stats.catalogValueEur'),
};
const TRACKED_SERIES = { _id: null, cards: sumOf('totalCards'), owned: sumOf('stats.ownedDistinct'), valueEur: sumOf('stats.valueEur') };

const groupSeries = async (match, group) => (await col.userSeries().aggregate([{ $match: match }, { $group: group }]).toArray())[0] ?? {};

/** Le catalogue d'un périmètre et ce qu'on en possède : manquantes et progression s'en déduisent. */
const progress = (catalog = 0, owned = 0) => ({
  catalog, owned, missing: Math.max(0, catalog - owned), completion: percent1(owned, catalog),
});

/**
 * Chiffres d'ensemble du collectionneur, dans la catégorie active.
 *
 * Ils se déduisent des compteurs déjà tenus par série (`userSeries`) : rien
 * à parcourir dans la collection. « Le catalogue » d'un collectionneur, ce
 * sont les séries qu'il suit ou dont il possède des cartes — pas les milliers
 * de séries publiées. Le vocabulaire des compteurs : CLAUDE.md, section 5.
 */
export async function collectionOverview({ scope: { userId, categoryId } }) {
  const match = { userId, ...(categoryId ? { categoryId } : {}) };
  return cached(userKey(userId, 'overview', categoryId), async () => {
    const [all, tracked, favorites, tags, lastBatches, topCards] = await Promise.all([
      groupSeries(match, ALL_SERIES),
      groupSeries({ ...match, tracked: true }, TRACKED_SERIES),
      col.favorites().countDocuments({ userId }),
      col.items().distinct('tags', match),
      col.batches().find({ userId }).sort({ createdAt: -1 }).limit(5).toArray(),
      col.items().find(match).sort({ 'card.priceEur': -1, _id: 1 }).limit(5)
        .project({ card: 1, quantity: 1, seriesId: 1, cardId: 1 }).toArray(),
    ]);
    return {
      series: { total: all.series ?? 0, tracked: all.tracked ?? 0, complete: all.complete ?? 0 },
      cards: {
        ...progress(all.cards, all.ownedDistinct),
        copies: all.ownedQty ?? 0,
        singles: all.singles ?? 0,
        duplicatedCards: all.duplicatedCards ?? 0,
        duplicatedCopies: all.duplicatedCopies ?? 0,
        extraCopies: all.extraCopies ?? 0,
      },
      tracked: { ...progress(tracked.cards, tracked.owned), valueEur: round2(tracked.valueEur) },
      value: {
        ownedEur: round2(all.valueEur),
        duplicatedEur: round2(all.duplicatedValueEur),
        catalogEur: round2(all.catalogValueEur),
      },
      favorites,
      tags: tags.filter(Boolean).length,
      lastBatches,
      topCards,
    };
  });
}
