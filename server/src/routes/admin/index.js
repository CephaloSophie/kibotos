import express from 'express';
import { col } from '../../db.js';
import { asyncRoute, escapeRegex, oid, pageMeta, pagination } from '../../lib.js';
import { can } from '../../auth/roles.js';
import { requirePermission } from '../../auth/middleware.js';
import { publicUser } from '../../users.js';
import seriesRoutes from './series.js';
import categoriesRoutes from './categories.js';
import reviewsRoutes from './reviews.js';
import usersRoutes from './users.js';
import settingsRoutes from './settings.js';

/**
 * API de l'espace d'administration, montée sur `/api/admin`.
 *
 * Contributeur (editor) au minimum pour y entrer ; chaque route précise
 * ensuite ce qu'elle exige. L'application mobile ne s'en sert pas.
 */
const router = express.Router();
router.use(requirePermission('admin.access'));

/** Un contributeur ne lit que ses propres actions ; un administrateur, tout. */
const auditScope = (user) => (can(user, 'audit.readAll') ? {} : { 'actor._id': user._id });

router.get('/me', (req, res) => res.json(publicUser(req.user)));

router.get('/overview', asyncRoute(async (req, res) => {
  const me = req.user._id;
  const [seriesByStatus, categoriesByStatus, usersByRole, pendingForMe, sentPending, recent, cards, collectors] = await Promise.all([
    col.series().aggregate([{ $match: { ownerId: null } }, { $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
    col.categories().aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
    can(req.user, 'user.manage')
      ? col.users().aggregate([{ $group: { _id: '$role', n: { $sum: 1 } } }]).toArray()
      : [],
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
    users: toMap(usersByRole),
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
  const from = req.query.from ? new Date(req.query.from) : null;
  const to = req.query.to ? new Date(req.query.to) : null;
  if ((from && !Number.isNaN(from.getTime())) || (to && !Number.isNaN(to.getTime()))) {
    filter.at = {};
    if (from && !Number.isNaN(from.getTime())) filter.at.$gte = from;
    if (to && !Number.isNaN(to.getTime())) filter.at.$lte = to;
  }

  const [data, total] = await Promise.all([
    col.auditLogs().find(filter).sort({ at: -1, _id: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.auditLogs().countDocuments(filter),
  ]);
  res.json({ data, meta: pageMeta(page, total) });
}));

/** Les auteurs d'actions, pour le filtre du journal. */
router.get('/audit/actors', requirePermission('audit.readAll'), asyncRoute(async (_req, res) => {
  const rows = await col.auditLogs().aggregate([
    { $group: { _id: '$actor._id', displayName: { $last: '$actor.displayName' }, username: { $last: '$actor.username' }, n: { $sum: 1 } } },
    { $sort: { n: -1 } },
    { $limit: 200 },
  ]).toArray();
  res.json({ data: rows });
}));

router.use('/series', requirePermission('series.draft'), seriesRoutes);
router.use('/categories', categoriesRoutes);
router.use('/reviews', reviewsRoutes);
router.use('/users', requirePermission('user.manage'), usersRoutes);
router.use('/settings', requirePermission('user.manage'), settingsRoutes);

export default router;
