import express from 'express';
import { col } from '../../db.js';
import { HttpError, asyncRoute } from '../../lib.js';
import { can } from '../../auth/roles.js';
import { dayOf, shiftDay } from '../../economy/days.js';
import { publicationState, receivePublication } from '../../economy/publication.js';
import { defaultBinderQuota } from '../../binder-quota.js';

/** L'économie, vue du back-office : ce que Kibôtos a reçu, et les chiffres du jour. */
const router = express.Router();

const MAX_DAYS = 370;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

router.get('/', asyncRoute(async (_req, res) => {
  // `defaultFreeBinders` : la limite réglée avant le back-office, pour qu'il reparte d'elle.
  res.json({ ...publicationState(), defaultFreeBinders: await defaultBinderQuota() });
}));

router.put('/publication', asyncRoute(async (req, res) => {
  if (!can(req.user, 'economy.publish')) throw new HttpError(403, 'Droits insuffisants pour publier les réglages');
  res.json(await receivePublication(req.body));
}));

/** Une ligne par jour, jours vides compris : une courbe ne saute pas les creux. */
router.get('/days', asyncRoute(async (req, res) => {
  const to = DAY.test(req.query.to) ? req.query.to : dayOf();
  const from = DAY.test(req.query.from) ? req.query.from : shiftDay(to, -29);
  const days = [];
  for (let day = from; day <= to && days.length < MAX_DAYS; day = shiftDay(day, 1)) days.push(day);
  const rows = await col.economyDays().find({ _id: { $in: days } }).toArray();
  const byDay = new Map(rows.map((r) => [r._id, r]));
  res.json({
    data: days.map((day) => {
      const { _id, ...counters } = byDay.get(day) ?? {};
      return { day, ...counters };
    }),
  });
}));

router.get('/summary', asyncRoute(async (_req, res) => {
  const [accounts, wallets, vip] = await Promise.all([
    col.users().estimatedDocumentCount(),
    col.wallets().estimatedDocumentCount(),
    col.wallets().countDocuments({ vipUntil: { $gt: new Date() } }),
  ]);
  res.json({ accounts, wallets, vip });
}));

export default router;
