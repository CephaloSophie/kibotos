import express from 'express';
import { col } from '../db.js';
import { asyncRoute } from '../lib.js';

const router = express.Router();

/**
 * Catégories publiées, pour choisir ses collections et passer de l'une à
 * l'autre. Chacune dit combien de séries le catalogue propose, et si le
 * collectionneur la suit.
 */
router.get('/', asyncRoute(async (req, res) => {
  const [categories, counts, mine] = await Promise.all([
    col.categories().find({ status: 'published' }, {
      projection: { name: 1, slug: 1, publisher: 1, icon: 1, color: 1, description: 1, order: 1 },
    }).sort({ order: 1, name: 1 }).toArray(),
    col.series().aggregate([
      { $match: { ownerId: null, status: 'published' } },
      { $group: { _id: '$categoryId', series: { $sum: 1 } } },
    ]).toArray(),
    col.userSeries().aggregate([
      { $match: { userId: req.user._id } },
      {
        $group: {
          _id: '$categoryId',
          tracked: { $sum: { $cond: ['$tracked', 1, 0] } },
          owned: { $sum: { $ifNull: ['$stats.ownedQty', 0] } },
        },
      },
    ]).toArray(),
  ]);

  const bySeries = new Map(counts.map((c) => [String(c._id), c.series]));
  const byMine = new Map(mine.map((m) => [String(m._id), m]));
  const followed = new Set((req.user.categoryIds ?? []).map(String));

  res.json({
    data: categories.map((c) => ({
      ...c,
      series: bySeries.get(String(c._id)) ?? 0,
      tracked: byMine.get(String(c._id))?.tracked ?? 0,
      copies: byMine.get(String(c._id))?.owned ?? 0,
      followed: followed.has(String(c._id)),
    })),
  });
}));

export default router;
