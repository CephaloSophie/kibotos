import express from 'express';
import { col } from '../db.js';
import {
  HttpError, asyncRoute, cardSnapshot, oid, pageMeta, pagination,
} from '../lib.js';
import { refreshUserSeriesStatsMany } from '../user-stats.js';
import { canSeeCard } from '../access.js';
import { addCopies, loadCard, removeCopies, toDate } from '../collection-write.js';

const router = express.Router();

/**
 * Mouvements de cartes : échange, don, vente, perte.
 *
 * Un mouvement dit ce qui **sort** de la collection et, pour un échange, ce
 * qui **entre** en retour. Il est daté automatiquement, garde une copie des
 * cartes concernées — pour rester lisible même si une carte disparaît du
 * catalogue — et reste annulable : annuler un mouvement remet la collection
 * dans l'état exact d'avant.
 */

export const KINDS = {
  trade: { label: 'Échange', needsIn: true },
  gift: { label: 'Don', needsIn: false },
  sale: { label: 'Vente', needsIn: false },
  loss: { label: 'Perte', needsIn: false },
};

/** Prix de vente par défaut, quand on ne le précise pas. */
const DEFAULT_SALE_PRICE = 0.1;

const trim = (value, max = 160) => {
  const text = String(value ?? '').trim();
  return text ? text.slice(0, max) : null;
};

const side = (card, quantity) => ({
  cardId: card._id,
  seriesId: card.seriesId,
  setNumber: card.setNumber,
  quantity,
  card: cardSnapshot(card),
});

/* ------------------------------------------------------------- création */

/**
 * Enregistre un mouvement et l'applique à la collection.
 *
 * Corps attendu : `kind`, `outCardId`, `inCardId` (échange), `quantity`,
 * `person`, `place`, `note`, `priceEur` (vente), `at` (sinon maintenant).
 */
router.post('/', asyncRoute(async (req, res) => {
  const kind = String(req.body?.kind ?? '').trim();
  if (!KINDS[kind]) {
    throw new HttpError(400, `Type de mouvement inconnu — attendu : ${Object.keys(KINDS).join(', ')}`);
  }

  const userId = req.user._id;
  const quantity = Math.max(1, Math.min(99, Number.parseInt(req.body?.quantity, 10) || 1));
  const outCard = await loadCard(req.body?.outCardId, req.user);

  let inCard = null;
  if (KINDS[kind].needsIn) {
    if (!req.body?.inCardId) throw new HttpError(400, 'Précisez la carte reçue en échange');
    inCard = await loadCard(req.body.inCardId, req.user);
    if (String(inCard._id) === String(outCard._id)) {
      throw new HttpError(400, 'La carte cédée et la carte reçue sont la même');
    }
  }

  let priceEur = null;
  if (kind === 'sale') {
    const raw = req.body?.priceEur;
    priceEur = raw === undefined || raw === null || raw === '' ? DEFAULT_SALE_PRICE : Number(raw);
    if (!Number.isFinite(priceEur) || priceEur < 0) throw new HttpError(400, 'Prix de vente invalide');
    priceEur = Math.round(priceEur * 100) / 100;
  }

  const at = toDate(req.body?.at);
  const doc = {
    userId,
    categoryId: outCard.categoryId ?? null,
    kind,
    at,
    out: side(outCard, quantity),
    in: inCard ? side(inCard, quantity) : null,
    person: trim(req.body?.person, 120),
    place: trim(req.body?.place, 120),
    note: trim(req.body?.note, 600),
    priceEur,
    cancelled: false,
    createdAt: new Date(),
  };

  const { insertedId } = await col.movements().insertOne(doc);

  // On retire d'abord : si la collection ne suit pas, rien n'a été ajouté.
  try {
    const { removed } = await removeCopies(userId, outCard._id, quantity);
    // Les tirages partis, pour qu'une annulation rende la reverse et pas une carte ordinaire.
    if (removed.some((c) => c.version)) {
      doc.out.versions = removed.map((c) => c.version ?? null);
      await col.movements().updateOne({ _id: insertedId, userId }, { $set: { 'out.versions': doc.out.versions } });
    }
  } catch (err) {
    await col.movements().deleteOne({ _id: insertedId, userId });
    throw err;
  }

  if (inCard) {
    await addCopies(userId, inCard, quantity, { acquiredAt: at, movementId: insertedId });
  }

  await refreshUserSeriesStatsMany(userId, [outCard.seriesId, inCard?.seriesId].filter(Boolean));
  res.status(201).json({ ...doc, _id: insertedId });
}));

/* -------------------------------------------------------------- lecture */

router.get('/', asyncRoute(async (req, res) => {
  const page = pagination(req.query, { defaultLimit: 25, maxLimit: 200 });
  const userId = req.user._id;
  const filter = { userId };
  if (req.scope.categoryId) filter.categoryId = req.scope.categoryId;

  if (req.query.kind && KINDS[req.query.kind]) filter.kind = req.query.kind;
  if (req.query.seriesId) {
    const id = oid(req.query.seriesId, 'série');
    filter.$or = [{ 'out.seriesId': id }, { 'in.seriesId': id }];
  }
  if (req.query.cardId) {
    const id = oid(req.query.cardId, 'carte');
    filter.$or = [{ 'out.cardId': id }, { 'in.cardId': id }];
  }
  if (req.query.active === 'true') filter.cancelled = { $ne: true };

  const [data, total, totals] = await Promise.all([
    col.movements().find(filter).sort({ at: -1, _id: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.movements().countDocuments(filter),
    col.movements().aggregate([
      { $match: { userId, cancelled: { $ne: true }, ...(req.scope.categoryId ? { categoryId: req.scope.categoryId } : {}) } },
      {
        $group: {
          _id: '$kind',
          mouvements: { $sum: 1 },
          cartes: { $sum: '$out.quantity' },
          encaisse: { $sum: { $multiply: [{ $ifNull: ['$priceEur', 0] }, '$out.quantity'] } },
        },
      },
    ]).toArray(),
  ]);

  res.json({
    data,
    meta: pageMeta(page, total),
    totals: totals.map((t) => ({
      kind: t._id,
      label: KINDS[t._id]?.label ?? t._id,
      mouvements: t.mouvements,
      cartes: t.cartes,
      encaisseEur: Math.round((t.encaisse ?? 0) * 100) / 100,
    })),
  });
}));

/* ------------------------------------------------------------ annulation */

/** Annule un mouvement : la carte cédée revient, la carte reçue repart. */
router.delete('/:id', asyncRoute(async (req, res) => {
  const userId = req.user._id;
  const _id = oid(req.params.id, 'mouvement');
  const movement = await col.movements().findOne({ _id, userId });
  if (!movement) throw new HttpError(404, 'Mouvement introuvable');
  if (movement.cancelled) throw new HttpError(400, 'Mouvement déjà annulé');

  if (movement.in) {
    try {
      await removeCopies(userId, movement.in.cardId, movement.in.quantity);
    } catch {
      throw new HttpError(400, 'La carte reçue n\'est plus en collection : annulation impossible sans la remettre');
    }
  }

  const outCard = await col.cards().findOne({ _id: movement.out.cardId });
  if (!canSeeCard(outCard, req.user)) throw new HttpError(400, 'La carte cédée n\'existe plus au catalogue');
  await addCopies(userId, outCard, movement.out.quantity, {
    acquiredAt: movement.at, movementId: _id, versions: movement.out.versions,
  });

  await col.movements().updateOne({ _id, userId }, { $set: { cancelled: true, cancelledAt: new Date() } });
  await refreshUserSeriesStatsMany(userId, [movement.out.seriesId, movement.in?.seriesId].filter(Boolean));

  res.json({ cancelled: true });
}));

export default router;
