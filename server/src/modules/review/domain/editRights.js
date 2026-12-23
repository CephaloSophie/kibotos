import { HttpError } from '../../../core/http/HttpError.js';
import { can } from '../../auth/domain/roles.js';

/**
 * Qui peut modifier une série du catalogue (fiche, cartes, visuels) :
 * - publiée : le super administrateur seul ;
 * - en validation : le super administrateur, ou la personne chargée de la valider ;
 * - brouillon ou refusée : son auteur, ou un administrateur.
 */
export function canEditSeries(user, series) {
  if (!user || !series || series.ownerId) return false;
  if (user.role === 'superadmin') return true;
  if (series.status === 'published') return false;
  if (series.status === 'pending') {
    return String(series.review?.assignedTo?._id ?? '') === String(user._id) && can(user, 'series.review');
  }
  return String(series.createdBy?._id ?? '') === String(user._id) || can(user, 'drafts.editAny');
}

export function assertCanEditSeries(user, series) {
  if (!canEditSeries(user, series)) {
    const why = series.status === 'published'
      ? 'Une série publiée ne se modifie que par un super administrateur'
      : series.status === 'pending'
        ? 'Cette série est en validation : retirez-la de la validation pour la modifier'
        : 'Ce brouillon appartient à un autre contributeur';
    throw new HttpError(403, why);
  }
}
