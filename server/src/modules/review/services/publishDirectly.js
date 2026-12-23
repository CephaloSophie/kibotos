import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { actorOf, audit } from '../../audit/services/audit.js';
import { loadTarget, publishTarget } from './reviewTarget.js';

/** Publication directe, sans validation : super administrateur seulement. */
export async function publishDirectly(user, type, id) {
  if (user.role !== 'superadmin') throw new HttpError(403, 'Seul un super administrateur publie sans validation');
  const target = await loadTarget(type, id);
  if (target.status === 'published') throw new HttpError(409, 'Déjà publiée');
  if (type === 'series' && !(await col.cards().countDocuments({ seriesId: target._id }))) {
    throw new HttpError(400, 'Une série sans carte ne peut pas être publiée');
  }
  const now = new Date();
  const signature = actorOf(user);
  if (target.review?._id) {
    await col.reviews().updateOne({ _id: target.review._id, status: 'pending' }, {
      $set: { status: 'approved', decidedBy: signature, decidedAt: now, comment: 'Publiée directement' },
      $push: { history: { at: now, by: signature, action: 'approved', comment: 'Publiée directement' } },
    });
  }
  await publishTarget(type, target, signature, now);
  await audit(user, `${type}.publish`, { type, id: target._id, label: target.name });
}
