import { ObjectId } from 'mongodb';
import { HttpError } from '../../../core/http/HttpError.js';
import { canReview } from '../../auth/domain/roles.js';

/** La fiche d'un validateur, telle que le back-office la transmet. */
export function readReviewer(raw) {
  const valid = raw && typeof raw === 'object' && typeof raw._id === 'string' && /^[a-f\d]{24}$/i.test(raw._id)
    && typeof raw.username === 'string' && raw.username;
  if (!valid) throw new HttpError(400, 'Choisissez un validateur');
  return {
    _id: new ObjectId(raw._id),
    username: raw.username.slice(0, 60),
    displayName: String(raw.displayName ?? raw.username).slice(0, 60),
    role: raw.role,
    status: raw.status,
  };
}

export const typeLabel = (type) => (type === 'category' ? 'la catégorie' : 'la série');

export function assertCanDecide(user, review) {
  if (review.status !== 'pending') throw new HttpError(409, 'Cette validation est déjà tranchée');
  if (String(review.submittedBy?._id) === String(user._id)) {
    throw new HttpError(403, 'On ne valide pas son propre envoi');
  }
  const assigned = String(review.assignedTo?._id) === String(user._id);
  if (!assigned && user.role !== 'superadmin') throw new HttpError(403, 'Cette validation est assignée à quelqu\'un d\'autre');
  if (!canReview(user, review.submittedBy?.role, review.type)) {
    throw new HttpError(403, 'Votre rôle ne permet pas de trancher cet envoi');
  }
}
