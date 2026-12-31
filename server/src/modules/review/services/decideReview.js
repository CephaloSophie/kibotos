import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { actorOf, audit } from '../../audit/services/audit.js';
import { assertCanDecide } from '../domain/reviewer.js';
import { loadReview } from './loadReview.js';
import { collectionOf, loadTarget, publishTarget } from './reviewTarget.js';

export async function decideReview(user, reviewId, decision, comment) {
  const review = await loadReview(reviewId);
  assertCanDecide(user, review);
  if (decision === 'rejected' && !String(comment ?? '').trim()) {
    throw new HttpError(400, 'Dites pourquoi vous refusez : l\'auteur doit savoir quoi corriger');
  }
  const target = await loadTarget(review.type, review.targetId);
  const now = new Date();
  const signature = actorOf(user);
  const note = comment ? String(comment).slice(0, 1000) : null;

  await col.reviews().updateOne({ _id: review._id }, {
    $set: { status: decision, decidedBy: signature, decidedAt: now, comment: note },
    $push: { history: { at: now, by: signature, action: decision, comment: note } },
  });

  if (decision === 'approved') {
    await publishTarget(review.type, target, signature, now);
  } else {
    await collectionOf(review.type).updateOne({ _id: target._id }, {
      $set: {
        status: 'rejected',
        rejection: { by: signature, at: now, comment: note },
        updatedAt: now,
        updatedBy: signature,
      },
      $unset: { review: '' },
    });
  }
  await audit(user, `${review.type}.${decision === 'approved' ? 'approve' : 'reject'}`, {
    type: review.type, id: target._id, label: target.name,
  }, { comment: note, meta: { submittedBy: review.submittedBy } });

  return col.reviews().findOne({ _id: review._id });
}
