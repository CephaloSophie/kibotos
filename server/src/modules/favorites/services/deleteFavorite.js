import { invalidateStats } from '../../../core/cache/statsCache.js';
import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';

export async function deleteFavorite({ user, params }) {
  const userId = user._id;
  const _id = oid(params.id, 'favori');
  const { deletedCount } = await col.favorites().deleteOne({ _id, userId });
  if (!deletedCount) throw new HttpError(404, 'Favori introuvable');
  await col.items().updateMany({ userId, favoriteIds: _id }, { $pull: { favoriteIds: _id } });
  invalidateStats(userId);
  return { deleted: true };
}
