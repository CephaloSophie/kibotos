import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { refreshUserSeriesStats } from '../../series/services/userStats.js';
import { findItem, loadCard, persist } from './copies.js';

export async function removeCopy({ user, params }) {
  const userId = user._id;
  const card = await loadCard(params.cardId, user);
  const copyId = oid(params.copyId, 'exemplaire');
  const item = await findItem(userId, card._id);
  if (!item) throw new HttpError(404, 'Carte absente de la collection');

  const copies = (item.copies ?? []).filter((c) => String(c._id) !== String(copyId));
  const saved = await persist({ ...item, copies });
  await refreshUserSeriesStats(userId, card.seriesId);
  return saved ?? { removed: true, cardId: card._id, quantity: 0 };
}
