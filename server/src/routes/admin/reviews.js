import express from 'express';
import { col } from '../../db.js';
import { asyncRoute, pageMeta, pagination } from '../../lib.js';
import { decideReview, eligibleReviewers, loadReview, reassignReview } from '../../workflow.js';

const router = express.Router();

/** Comptes à qui l'on peut envoyer une série (ou une catégorie) à valider. */
router.get('/reviewers', asyncRoute(async (req, res) => {
  // Pour réassigner, on cherche qui peut valider l'auteur de l'envoi, pas soi-même.
  if (req.query.review) {
    const review = await loadReview(req.query.review);
    const data = await eligibleReviewers(review.submittedBy, review.type);
    return res.json({ data });
  }
  const type = req.query.type === 'category' ? 'category' : 'series';
  const data = await eligibleReviewers(req.user, type);
  return res.json({ data });
}));

/**
 * File de validation.
 *
 * `box=assigned` (par défaut) : ce qu'on m'a confié ; `box=sent` : ce que
 * j'ai envoyé ; `box=all` : tout (administrateurs).
 */
router.get('/', asyncRoute(async (req, res) => {
  const page = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const box = ['assigned', 'sent', 'all'].includes(req.query.box) ? req.query.box : 'assigned';
  const filter = {};
  if (box === 'assigned') filter['assignedTo._id'] = req.user._id;
  if (box === 'sent') filter['submittedBy._id'] = req.user._id;
  if (box === 'all' && req.user.role === 'editor') filter['submittedBy._id'] = req.user._id;
  if (['pending', 'approved', 'rejected', 'withdrawn'].includes(req.query.status)) filter.status = req.query.status;
  if (['series', 'category'].includes(req.query.type)) filter.type = req.query.type;

  const [data, total, pendingForMe] = await Promise.all([
    col.reviews().find(filter, { projection: { history: 0 } })
      .sort({ status: 1, submittedAt: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.reviews().countDocuments(filter),
    col.reviews().countDocuments({ status: 'pending', 'assignedTo._id': req.user._id }),
  ]);
  res.json({ data, meta: pageMeta(page, total), pendingForMe });
}));

router.get('/:id', asyncRoute(async (req, res) => {
  res.json(await loadReview(req.params.id));
}));

router.post('/:id/approve', asyncRoute(async (req, res) => {
  res.json(await decideReview(req.user, req.params.id, 'approved', req.body?.comment));
}));

router.post('/:id/reject', asyncRoute(async (req, res) => {
  res.json(await decideReview(req.user, req.params.id, 'rejected', req.body?.comment));
}));

router.post('/:id/reassign', asyncRoute(async (req, res) => {
  res.json(await reassignReview(req.user, req.params.id, req.body?.assignedTo));
}));

export default router;
