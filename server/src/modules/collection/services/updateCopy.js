import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { refreshUserSeriesStats } from '../../series/services/userStats.js';
import { parseVersion } from '../domain/printings.js';
import { findItem, loadCard, persist, toDate } from './copies.js';

export async function updateCopy({ user, params, body }) {
  const userId = user._id;
  const card = await loadCard(params.cardId, user);
  const copyId = oid(params.copyId, 'exemplaire');
  const item = await findItem(userId, card._id);
  if (!item) throw new HttpError(404, 'Carte absente de la collection');

  const copies = (item.copies ?? []).map((c) => (String(c._id) === String(copyId)
    ? {
      ...c,
      acquiredAt: body.acquiredAt !== undefined ? toDate(body.acquiredAt) : c.acquiredAt,
      note: body.note !== undefined ? (body.note ?? null) : c.note,
      condition: body.condition !== undefined ? (body.condition ?? null) : (c.condition ?? null),
      version: body.version !== undefined ? parseVersion(body.version, card) : (c.version ?? null),
    }
    : c));

  await persist({ ...item, copies });
  await refreshUserSeriesStats(userId, card.seriesId);
  return await findItem(userId, card._id);
}
