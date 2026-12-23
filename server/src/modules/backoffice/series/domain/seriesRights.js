import { can } from '../../../auth/domain/roles.js';
import { canEditSeries } from '../../../review/domain/editRights.js';

/** Ce que le compte peut faire de cette série : l'interface n'affiche que ça. */
export function rightsOn(user, series) {
  const editable = canEditSeries(user, series);
  const isAuthor = String(series.createdBy?._id ?? '') === String(user._id);
  return {
    edit: editable,
    editPrices: series.status === 'published' ? can(user, 'card.price') : editable,
    submit: ['draft', 'rejected'].includes(series.status) && (isAuthor || can(user, 'drafts.editAny')),
    withdraw: series.status === 'pending'
      && (String(series.review?.submittedBy?._id ?? '') === String(user._id) || user.role === 'superadmin'),
    publish: user.role === 'superadmin' && series.status !== 'published',
    delete: series.status === 'published' ? user.role === 'superadmin' : editable,
  };
}
