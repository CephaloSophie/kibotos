import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { actorOf, audit } from '../../audit/services/audit.js';
import { can, canReview } from '../../auth/domain/roles.js';
import { readReviewer, typeLabel } from '../domain/reviewer.js';
import { STATUS_LABELS } from '../domain/statusLabels.js';
import { collectionOf, loadTarget } from './reviewTarget.js';

/** Envoie un brouillon (ou une série refusée) en validation, à une personne précise. */
export async function submitForReview(user, type, id, { assignedTo, message } = {}) {
  const target = await loadTarget(type, id);
  if (!['draft', 'rejected'].includes(target.status)) {
    throw new HttpError(409, `Seul un brouillon ou un envoi refusé peut partir en validation (${typeLabel(type)} est « ${STATUS_LABELS[target.status] ?? target.status} »)`);
  }
  const isAuthor = String(target.createdBy?._id ?? '') === String(user._id);
  if (!isAuthor && !can(user, 'drafts.editAny')) throw new HttpError(403, 'Seul l\'auteur peut envoyer ce brouillon');
  if (type === 'series' && !(await col.cards().countDocuments({ seriesId: target._id }))) {
    throw new HttpError(400, 'Une série sans carte ne peut pas être envoyée en validation');
  }

  const reviewer = readReviewer(assignedTo);
  if (!canReview(reviewer, user.role, type) || String(reviewer._id) === String(user._id)) {
    throw new HttpError(400, type === 'category'
      ? 'Une catégorie se fait valider par un super administrateur'
      : 'Choisissez un validateur de rôle supérieur au vôtre');
  }

  const now = new Date();
  const signature = actorOf(user);
  const review = {
    type,
    targetId: target._id,
    label: target.name,
    status: 'pending',
    submittedBy: signature,
    submittedAt: now,
    message: message ? String(message).slice(0, 1000) : null,
    assignedTo: actorOf(reviewer),
    decidedBy: null,
    decidedAt: null,
    comment: null,
    history: [{ at: now, by: signature, action: 'submitted', to: actorOf(reviewer), comment: message ?? null }],
  };
  const { insertedId } = await col.reviews().insertOne(review);

  await collectionOf(type).updateOne({ _id: target._id }, {
    $set: {
      status: 'pending',
      review: { _id: insertedId, assignedTo: actorOf(reviewer), submittedBy: signature, submittedAt: now },
      updatedAt: now,
      updatedBy: signature,
    },
  });
  await audit(user, `${type}.submit`, { type, id: target._id, label: target.name }, {
    comment: review.message,
    meta: { assignedTo: actorOf(reviewer) },
  });
  return { ...review, _id: insertedId };
}
