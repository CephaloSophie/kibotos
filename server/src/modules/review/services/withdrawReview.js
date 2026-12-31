import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { actorOf, audit } from '../../audit/services/audit.js';
import { collectionOf, loadTarget } from './reviewTarget.js';

/** L'auteur reprend son envoi avant décision : retour au brouillon. */
export async function withdrawReview(user, type, id) {
  const target = await loadTarget(type, id);
  if (target.status !== 'pending') throw new HttpError(409, 'Rien à retirer : ce n\'est pas en validation');
  const review = await col.reviews().findOne({ _id: target.review?._id, status: 'pending' });
  const isSubmitter = String(review?.submittedBy?._id ?? '') === String(user._id);
  if (!isSubmitter && user.role !== 'superadmin') throw new HttpError(403, 'Seul l\'auteur de l\'envoi peut le retirer');

  const now = new Date();
  const signature = actorOf(user);
  if (review) {
    await col.reviews().updateOne({ _id: review._id }, {
      $set: { status: 'withdrawn', decidedBy: signature, decidedAt: now },
      $push: { history: { at: now, by: signature, action: 'withdrawn' } },
    });
  }
  await collectionOf(type).updateOne({ _id: target._id }, {
    $set: { status: 'draft', updatedAt: now, updatedBy: signature },
    $unset: { review: '' },
  });
  await audit(user, `${type}.withdraw`, { type, id: target._id, label: target.name });
}
