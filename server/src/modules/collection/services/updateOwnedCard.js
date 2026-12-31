import { ObjectId } from 'mongodb';
import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { cardSnapshot } from '../../cards/domain/cardSnapshot.js';
import { refreshUserSeriesStats } from '../../series/services/userStats.js';
import { assignVersions, splitCopies } from '../domain/printings.js';
import { addCopies, findItem, loadCard, recompute, toDate } from './copies.js';

/** Quantité, tirages, tags, favoris et note d'une carte de la collection. */
export async function updateOwnedCard({ user, params, body }) {
  const userId = user._id;
  const card = await loadCard(params.cardId, user);
  let item = await findItem(userId, card._id);

  if (!item) {
    const wanted = body.quantity !== undefined ? Number(body.quantity) : 1;
    if (wanted <= 0) throw new HttpError(400, 'Carte absente de la collection');
    ({ item } = await addCopies(userId, card, wanted, { acquiredAt: body.acquiredAt }));
  }

  const set = { updatedAt: new Date() };
  let copies = item.copies ?? [];

  if (body.quantity !== undefined) {
    const target = Math.max(0, Math.min(999, Number(body.quantity) || 0));
    if (target > copies.length) {
      const date = toDate(body.acquiredAt);
      copies = [...copies, ...Array.from({ length: target - copies.length }, () => ({
        _id: new ObjectId(), acquiredAt: date, note: null, batchId: null, lineId: null,
      }))];
    } else if (target < copies.length) {
      copies = splitCopies(copies, card.versions, copies.length - target).kept;
    }
  }
  // Combien de ces exemplaires sont des reverses, des tampons… : { Reverse: 1 }.
  if (body.versions !== undefined) copies = assignVersions(copies, card, body.versions);

  if (Array.isArray(body.tags)) {
    set.tags = [...new Set(body.tags.map((t) => String(t).trim().slice(0, 40)).filter(Boolean))].slice(0, 20);
  }
  if (Array.isArray(body.favoriteIds)) {
    const own = new Set((await col.favorites().distinct('_id', { userId })).map(String));
    set.favoriteIds = [...new Set(body.favoriteIds.map((f) => String(f)))]
      .map((f) => oid(f, 'favori'))
      .filter((f) => own.has(String(f)));
  }
  if (body.note !== undefined) set.note = body.note ? String(body.note).slice(0, 1000) : null;

  const merged = recompute({ ...item, copies });
  if (merged.quantity === 0) {
    await col.items().deleteOne({ _id: item._id, userId });
    await refreshUserSeriesStats(userId, card.seriesId);
    return { removed: true, cardId: card._id, quantity: 0 };
  }

  await col.items().updateOne({ _id: item._id, userId }, { $set: { ...set, ...merged, card: cardSnapshot(card) } });
  await refreshUserSeriesStats(userId, card.seriesId);
  const fresh = await col.items().findOne({ _id: item._id, userId });
  return fresh;
}
