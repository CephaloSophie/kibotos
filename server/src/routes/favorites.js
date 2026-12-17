import express from 'express';
import { col } from '../db.js';
import { HttpError, asyncRoute, oid } from '../lib.js';
import { invalidateStats } from '../cache.js';

const router = express.Router();

const PALETTE = ['#f43f5e', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#eab308'];
const MAX_LISTS = 100;

/** Listes de favoris du collectionneur + nombre de cartes et valeur de chacune. */
router.get('/', asyncRoute(async (req, res) => {
  const userId = req.user._id;
  const lists = await col.favorites().find({ userId }).sort({ order: 1, name: 1 }).toArray();

  // Une agrégation par liste : le $match est servi par l'index { userId, favoriteIds },
  // là où un $unwind global parcourrait toute la collection.
  const totals = await Promise.all(lists.map(async (l) => {
    const [row] = await col.items().aggregate([
      { $match: { userId, favoriteIds: l._id } },
      {
        $group: {
          _id: null,
          cards: { $sum: 1 },
          copies: { $sum: '$quantity' },
          value: { $sum: { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] } },
        },
      },
    ]).toArray();
    return row ?? { cards: 0, copies: 0, value: 0 };
  }));

  res.json({
    data: lists.map((l, i) => ({
      ...l,
      cards: totals[i].cards,
      copies: totals[i].copies,
      valueEur: Math.round(totals[i].value * 100) / 100,
    })),
  });
}));

router.post('/', asyncRoute(async (req, res) => {
  const userId = req.user._id;
  const name = String(req.body?.name ?? '').trim().slice(0, 60);
  if (!name) throw new HttpError(400, 'Nom requis');
  if (await col.favorites().findOne({ userId, name })) throw new HttpError(409, `« ${name} » existe déjà`);

  const count = await col.favorites().countDocuments({ userId });
  if (count >= MAX_LISTS) throw new HttpError(409, `${MAX_LISTS} listes de favoris au plus`);
  const doc = {
    userId,
    name,
    color: /^#[0-9a-f]{6}$/i.test(req.body?.color ?? '') ? req.body.color : PALETTE[count % PALETTE.length],
    emoji: req.body?.emoji ? String(req.body.emoji).slice(0, 4) : '★',
    order: count,
    createdAt: new Date(),
  };
  const { insertedId } = await col.favorites().insertOne(doc);
  res.status(201).json({ _id: insertedId, ...doc, cards: 0, copies: 0, valueEur: 0 });
}));

router.patch('/:id', asyncRoute(async (req, res) => {
  const userId = req.user._id;
  const _id = oid(req.params.id, 'favori');
  const set = {};
  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim().slice(0, 60);
    if (!name) throw new HttpError(400, 'Nom requis');
    const clash = await col.favorites().findOne({ userId, name, _id: { $ne: _id } });
    if (clash) throw new HttpError(409, `« ${name} » existe déjà`);
    set.name = name;
  }
  if (/^#[0-9a-f]{6}$/i.test(req.body.color ?? '')) set.color = req.body.color;
  if (req.body.emoji !== undefined) set.emoji = String(req.body.emoji).slice(0, 4);
  if (Number.isFinite(Number(req.body.order))) set.order = Number(req.body.order);

  const fav = await col.favorites().findOneAndUpdate({ _id, userId }, { $set: set }, { returnDocument: 'after' });
  if (!fav) throw new HttpError(404, 'Favori introuvable');
  invalidateStats(userId);
  res.json(fav);
}));

router.delete('/:id', asyncRoute(async (req, res) => {
  const userId = req.user._id;
  const _id = oid(req.params.id, 'favori');
  const { deletedCount } = await col.favorites().deleteOne({ _id, userId });
  if (!deletedCount) throw new HttpError(404, 'Favori introuvable');
  await col.items().updateMany({ userId, favoriteIds: _id }, { $pull: { favoriteIds: _id } });
  invalidateStats(userId);
  res.json({ deleted: true });
}));

/** Assigne / retire une carte d'une liste de favoris. */
router.post('/:id/cards/:cardId', asyncRoute(async (req, res) => {
  const userId = req.user._id;
  const favoriteId = oid(req.params.id, 'favori');
  const cardId = oid(req.params.cardId, 'carte');
  const fav = await col.favorites().findOne({ _id: favoriteId, userId });
  if (!fav) throw new HttpError(404, 'Favori introuvable');

  const remove = req.body?.remove === true;
  const update = remove ? { $pull: { favoriteIds: favoriteId } } : { $addToSet: { favoriteIds: favoriteId } };
  const { matchedCount } = await col.items().updateOne({ userId, cardId }, update);
  if (!matchedCount) throw new HttpError(400, 'Ajoutez d\'abord la carte à votre collection');
  invalidateStats(userId);

  res.json({ ok: true, favoriteId, cardId, removed: remove });
}));

export default router;
