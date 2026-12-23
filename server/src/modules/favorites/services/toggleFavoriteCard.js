import { invalidateStats } from '../../../core/cache/statsCache.js';
import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';

/** Assigne / retire une carte d'une liste de favoris. */
export async function toggleFavoriteCard({ user, params, body }) {
  const userId = user._id;
  const favoriteId = oid(params.id, 'favori');
  const cardId = oid(params.cardId, 'carte');
  const fav = await col.favorites().findOne({ _id: favoriteId, userId });
  if (!fav) throw new HttpError(404, 'Favori introuvable');

  const remove = body?.remove === true;
  const update = remove ? { $pull: { favoriteIds: favoriteId } } : { $addToSet: { favoriteIds: favoriteId } };
  const { matchedCount } = await col.items().updateOne({ userId, cardId }, update);
  if (!matchedCount) throw new HttpError(400, 'Ajoutez d\'abord la carte à votre collection');
  invalidateStats(userId);

  return { ok: true, favoriteId, cardId, removed: remove };
}
