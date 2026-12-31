import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { actorOf, audit } from '../../audit/services/audit.js';
import { canReview } from '../../auth/domain/roles.js';
import { readReviewer } from '../domain/reviewer.js';
import { loadReview } from './loadReview.js';
import { collectionOf } from './reviewTarget.js';

export async function reassignReview(user, reviewId, assignedTo) {
  const review = await loadReview(reviewId);
  if (review.status !== 'pending') throw new HttpError(409, 'Cette validation est déjà tranchée');
  const assigned = String(review.assignedTo?._id) === String(user._id);
  if (!assigned && user.role !== 'superadmin') throw new HttpError(403, 'Seul le validateur assigné ou un super administrateur peut réassigner');

  const reviewer = readReviewer(assignedTo);
  if (!canReview(reviewer, review.submittedBy?.role, review.type)
    || String(reviewer._id) === String(review.submittedBy?._id)) {
    throw new HttpError(400, 'Ce compte ne peut pas valider cet envoi');
  }
  const now = new Date();
  const signature = actorOf(user);
  await col.reviews().updateOne({ _id: review._id }, {
    $set: { assignedTo: actorOf(reviewer) },
    $push: { history: { at: now, by: signature, action: 'reassigned', to: actorOf(reviewer) } },
  });
  await collectionOf(review.type).updateOne({ _id: review.targetId }, { $set: { 'review.assignedTo': actorOf(reviewer) } });
  await audit(user, 'review.reassign', { type: review.type, id: review.targetId, label: review.label }, {
    meta: { from: review.assignedTo, to: actorOf(reviewer) },
  });
  return col.reviews().findOne({ _id: review._id });
}
