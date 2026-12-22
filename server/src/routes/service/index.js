import express from 'express';
import { col } from '../../db.js';
import { asyncRoute, escapeRegex, oid, pageMeta, pagination } from '../../lib.js';
import { VERSION } from '../../config.js';
import { can } from '../../auth/roles.js';
import { requirePermission } from '../../auth/middleware.js';
import seriesRoutes from './series.js';
import categoriesRoutes from './categories.js';
import reviewsRoutes from './reviews.js';
import playersRoutes from './players.js';
import economyRoutes from './economy.js';

/**
 * API du canal de service (`/service`), que seul le back-office appelle.
 *
 * L'auteur de l'appel est un membre de l'équipe, contributeur (editor) au
 * minimum ; chaque route précise ensuite ce qu'elle exige.
 */
const router = express.Router();
router.use(requirePermission('admin.access'));

/** Un contributeur ne lit que ses propres actions ; un administrateur, tout. */
const auditScope = (user) => (can(user, 'audit.readAll') ? {} : { 'actor._id': user._id });

router.get('/health', (_req, res) => res.json({ ok: true, version: VERSION }));

router.get('/overview', asyncRoute(async (req, res) => {
  const me = req.user._id;
  const [seriesByStatus, categoriesByStatus, pendingForMe, sentPending, recent, cards, collectors] = await Promise.all([
    col.series().aggregate([{ $match: { ownerId: null } }, { $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
    col.categories().aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
    col.reviews().find({ status: 'pending', 'assignedTo._id': me }, { projection: { history: 0 } })
      .sort({ submittedAt: 1 }).limit(10).toArray(),
    col.reviews().countDocuments({ status: 'pending', 'submittedBy._id': me }),
    col.auditLogs().find(auditScope(req.user)).sort({ at: -1 }).limit(15).toArray(),
    col.cards().estimatedDocumentCount(),
    col.users().estimatedDocumentCount(),
  ]);
  const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id ?? 'inconnu', r.n]));
  res.json({
    series: toMap(seriesByStatus),
    categories: toMap(categoriesByStatus),
    cards,
    accounts: collectors,
    pendingForMe,
    sentPending,
    recent,
  });
}));

/** Journal : qui a fait quoi, sur quoi, quand — filtrable. */
router.get('/audit', asyncRoute(async (req, res) => {
  const page = pagination(req.query, { defaultLimit: 30, maxLimit: 200 });
  const filter = { ...auditScope(req.user) };
  if (req.query.actor && can(req.user, 'audit.readAll')) filter['actor._id'] = oid(req.query.actor, 'compte');
  if (req.query.action) filter.action = new RegExp(`^${escapeRegex(String(req.query.action))}`);
  if (['series', 'card', 'category', 'user'].includes(req.query.type)) filter['target.type'] = req.query.type;
  if (req.query.seriesId) filter['target.seriesId'] = oid(req.query.seriesId, 'série');
  if (req.query.q) filter['target.label'] = new RegExp(escapeRegex(String(req.query.q)), 'i');
  // Une recherche dans le texte lit chaque ligne : sans période donnée, les 90 derniers jours.
  const from = req.query.from ? new Date(req.query.from) : req.query.q ? new Date(Date.now() - 90 * 86_400_000) : null;
  const to = req.query.to ? new Date(req.query.to) : null;
  if ((from && !Number.isNaN(from.getTime())) || (to && !Number.isNaN(to.getTime()))) {
    filter.at = {};
    if (from && !Number.isNaN(from.getTime())) filter.at.$gte = from;
    if (to && !Number.isNaN(to.getTime())) filter.at.$lte = to;
  }

  const [data, total] = await Promise.all([
    col.auditLogs().find(filter).sort({ at: -1, _id: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.auditLogs().countDocuments(filter, { limit: 10_000 }),
  ]);
  res.json({ data, meta: pageMeta(page, total) });
}));

router.use('/series', requirePermission('series.draft'), seriesRoutes);
router.use('/categories', categoriesRoutes);
router.use('/reviews', reviewsRoutes);
router.use('/players', requirePermission('user.manage'), playersRoutes);
router.use('/economy', requirePermission('user.manage'), economyRoutes);

export default router;
