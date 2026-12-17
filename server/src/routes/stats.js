import express from 'express';
import { col } from '../db.js';
import { asyncRoute } from '../lib.js';
import { cached, userKey } from '../cache.js';
import { recomputeUserStats } from '../user-stats.js';

const router = express.Router();

/**
 * Chiffres d'ensemble du collectionneur, dans la catégorie active.
 *
 * Ils se déduisent des compteurs déjà tenus par série (`userSeries`) : rien
 * à parcourir dans la collection. « Le catalogue » d'un collectionneur, ce
 * sont les séries qu'il suit ou dont il possède des cartes — pas les milliers
 * de séries publiées.
 */
router.get('/', asyncRoute(async (req, res) => {
  const { userId, categoryId } = req.scope;
  const match = { userId };
  if (categoryId) match.categoryId = categoryId;
  const itemMatch = { ...match };

  const payload = await cached(userKey(userId, 'overview', categoryId), async () => {
    const [seriesAgg] = await col.userSeries().aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          series: { $sum: 1 },
          tracked: { $sum: { $cond: ['$tracked', 1, 0] } },
          cards: { $sum: { $ifNull: ['$totalCards', 0] } },
          ownedDistinct: { $sum: { $ifNull: ['$stats.ownedDistinct', 0] } },
          ownedQty: { $sum: { $ifNull: ['$stats.ownedQty', 0] } },
          singles: { $sum: { $ifNull: ['$stats.singles', 0] } },
          duplicatedCards: { $sum: { $ifNull: ['$stats.duplicatedCards', 0] } },
          duplicatedCopies: { $sum: { $ifNull: ['$stats.duplicatedCopies', 0] } },
          extraCopies: { $sum: { $ifNull: ['$stats.extraCopies', 0] } },
          duplicatedValueEur: { $sum: { $ifNull: ['$stats.duplicatedValueEur', 0] } },
          valueEur: { $sum: { $ifNull: ['$stats.valueEur', 0] } },
          catalogValueEur: { $sum: { $ifNull: ['$stats.catalogValueEur', 0] } },
          complete: {
            $sum: { $cond: [{ $and: [{ $gt: ['$totalCards', 0] }, { $eq: ['$stats.missing', 0] }] }, 1, 0] },
          },
        },
      },
    ]).toArray();

    const [trackedAgg] = await col.userSeries().aggregate([
      { $match: { ...match, tracked: true } },
      {
        $group: {
          _id: null,
          cards: { $sum: { $ifNull: ['$totalCards', 0] } },
          owned: { $sum: { $ifNull: ['$stats.ownedDistinct', 0] } },
          valueEur: { $sum: { $ifNull: ['$stats.valueEur', 0] } },
        },
      },
    ]).toArray();

    const [favorites, tags, lastBatches, topCards] = await Promise.all([
      col.favorites().countDocuments({ userId }),
      col.items().distinct('tags', itemMatch),
      col.batches().find({ userId }).sort({ createdAt: -1 }).limit(5).toArray(),
      col.items().find(itemMatch).sort({ 'card.priceEur': -1 }).limit(5)
        .project({ card: 1, quantity: 1, seriesId: 1, cardId: 1 }).toArray(),
    ]);

    const base = seriesAgg ?? {};
    const totalCards = base.cards ?? 0;
    const owned = base.ownedDistinct ?? 0;

    return {
      series: {
        total: base.series ?? 0,
        tracked: base.tracked ?? 0,
        complete: base.complete ?? 0,
      },
      cards: {
        catalog: totalCards,
        owned,                                   // cartes différentes possédées
        copies: base.ownedQty ?? 0,              // exemplaires, doublons compris
        singles: base.singles ?? 0,              // cartes en un seul exemplaire
        duplicatedCards: base.duplicatedCards ?? 0,   // cartes en 2 exemplaires ou plus
        duplicatedCopies: base.duplicatedCopies ?? 0, // exemplaires de ces cartes
        extraCopies: base.extraCopies ?? 0,
        missing: Math.max(0, totalCards - owned),
        completion: totalCards ? Math.round((owned / totalCards) * 1000) / 10 : 0,
      },
      tracked: {
        catalog: trackedAgg?.cards ?? 0,
        owned: trackedAgg?.owned ?? 0,
        missing: Math.max(0, (trackedAgg?.cards ?? 0) - (trackedAgg?.owned ?? 0)),
        completion: trackedAgg?.cards ? Math.round(((trackedAgg.owned ?? 0) / trackedAgg.cards) * 1000) / 10 : 0,
        valueEur: Math.round((trackedAgg?.valueEur ?? 0) * 100) / 100,
      },
      value: {
        ownedEur: Math.round((base.valueEur ?? 0) * 100) / 100,
        duplicatedEur: Math.round((base.duplicatedValueEur ?? 0) * 100) / 100,
        catalogEur: Math.round((base.catalogValueEur ?? 0) * 100) / 100,
      },
      favorites,
      tags: (tags ?? []).filter(Boolean).length,
      lastBatches,
      topCards,
    };
  });

  res.json(payload);
}));

/** Répartition par rareté sur la collection possédée. */
router.get('/rarities', asyncRoute(async (req, res) => {
  const { userId, categoryId } = req.scope;
  const match = { userId };
  if (categoryId) match.categoryId = categoryId;
  const data = await cached(userKey(userId, 'rarities', categoryId), () => col.items().aggregate([
    { $match: match },
    {
      $group: {
        _id: { $ifNull: ['$card.rarity', 'Inconnue'] },
        cards: { $sum: 1 },
        copies: { $sum: '$quantity' },
        valueEur: { $sum: { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] } },
      },
    },
    { $sort: { copies: -1 } },
  ], { allowDiskUse: true }).toArray());
  res.json({ data: data.map((d) => ({ rarity: d._id, cards: d.cards, copies: d.copies, valueEur: Math.round(d.valueEur * 100) / 100 })) });
}));

/** Remise à plat des compteurs du collectionneur. */
router.post('/recompute', asyncRoute(async (req, res) => {
  const series = await recomputeUserStats(req.user._id);
  res.json({ series });
}));

export default router;
