import { col } from '../../../../core/database/collections.js';
import { pageMeta, pagination } from '../../../../core/http/pagination.js';

/**
 * File de validation.
 *
 * `box=assigned` (par défaut) : ce qu'on m'a confié ; `box=sent` : ce que
 * j'ai envoyé ; `box=all` : tout (administrateurs).
 */
export async function listReviews({ user, query }) {
  const page = pagination(query, { defaultLimit: 20, maxLimit: 100 });
  const box = ['assigned', 'sent', 'all'].includes(query.box) ? query.box : 'assigned';
  const filter = {};
  if (box === 'assigned') filter['assignedTo._id'] = user._id;
  if (box === 'sent') filter['submittedBy._id'] = user._id;
  if (box === 'all' && user.role === 'editor') filter['submittedBy._id'] = user._id;
  if (['pending', 'approved', 'rejected', 'withdrawn'].includes(query.status)) filter.status = query.status;
  if (['series', 'category'].includes(query.type)) filter.type = query.type;

  const [data, total, pendingForMe] = await Promise.all([
    col.reviews().find(filter, { projection: { history: 0 } })
      .sort({ submittedAt: -1, _id: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.reviews().countDocuments(filter, { limit: 10_000 }),
    col.reviews().countDocuments({ status: 'pending', 'assignedTo._id': user._id }),
  ]);
  return { data, meta: pageMeta(page, total), pendingForMe };
}
