import express from 'express';
import { asyncRoute, pageMeta, pagination } from '../lib.js';
import { col } from '../db.js';
import { current } from '../economy/publication.js';
import { claimDaily, dailyState } from '../economy/rewards.js';
import { recordScan, scanState } from '../economy/scans.js';
import { buyOffer, convertToBinder, convertibleBinders, visibleOffers } from '../economy/shop.js';
import { isVip, walletOf } from '../economy/wallet.js';
import { binderLimits } from '../binder-quota.js';

/**
 * L'économie, vue du joueur : diamants, VIP, scans, classeurs, boutique.
 * Tant que le back-office n'a rien publié, `enabled: false` et aucun écran ne
 * s'affiche.
 */
const router = express.Router();

/** Annonces : jamais aux joueurs VIP quand le réglage le dit. */
function adsFor(vip) {
  const ads = current()?.ads;
  if (!ads?.enabled || (vip && ads.hiddenForVip)) return { enabled: false };
  return ads;
}

async function stateOf(user) {
  const enabled = current() !== null;
  const wallet = await walletOf(user._id);
  const [scans, binders] = await Promise.all([scanState(user._id, wallet), binderLimits(user)]);
  const vip = isVip(wallet);
  return {
    enabled,
    diamonds: wallet.diamonds,
    vip: { active: vip, until: vip ? wallet.vipUntil : null },
    daily: dailyState(wallet),
    scans,
    binders,
    convertible: convertibleBinders(),
    offers: visibleOffers(wallet),
    ads: adsFor(vip),
  };
}

router.get('/', asyncRoute(async (req, res) => {
  res.json(await stateOf(req.user));
}));

/** L'application s'ouvre : les diamants du jour, une fois par jour civil. */
router.post('/connexion', asyncRoute(async (req, res) => {
  const { granted } = await claimDaily(req.user._id);
  res.json({ granted, state: await stateOf(req.user) });
}));

/** Des diamants contre un classeur. */
router.post('/binders', asyncRoute(async (req, res) => {
  const { replayed } = await convertToBinder(req.user._id, req.body);
  res.status(replayed ? 200 : 201).json(await stateOf(req.user));
}));

router.post('/purchases', asyncRoute(async (req, res) => {
  const { replayed } = await buyOffer(req.user._id, req.body);
  res.status(replayed ? 200 : 201).json(await stateOf(req.user));
}));

router.get('/scans', asyncRoute(async (req, res) => {
  res.json(await scanState(req.user._id, await walletOf(req.user._id)));
}));

/** Une carte vient d'être confirmée dans le viseur. */
router.post('/scans', asyncRoute(async (req, res) => {
  res.json(await recordScan(req.user._id, req.body?.scanId));
}));

/** Ce qui est entré et sorti du portefeuille. */
router.get('/operations', asyncRoute(async (req, res) => {
  const page = pagination(req.query, { defaultLimit: 20, maxLimit: 50 });
  const filter = { userId: req.user._id, status: 'done' };
  const [rows, total] = await Promise.all([
    col.walletOps().find(filter, { projection: { type: 1, label: 1, at: 1, effect: 1 } })
      .sort({ at: -1, _id: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.walletOps().countDocuments(filter, { limit: 10_000 }),
  ]);
  res.json({
    data: rows.map((o) => ({
      _id: o._id, type: o.type, label: o.label, at: o.at,
      diamonds: o.effect.diamonds, vipDays: o.effect.vipDays, scans: o.effect.scans, binders: o.effect.binders.length,
    })),
    meta: pageMeta(page, total),
  });
}));

export default router;
