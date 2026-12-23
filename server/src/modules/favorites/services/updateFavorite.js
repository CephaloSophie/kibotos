import { invalidateStats } from '../../../core/cache/statsCache.js';
import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';

export async function updateFavorite({ user, params, body }) {
  const userId = user._id;
  const _id = oid(params.id, 'favori');
  const set = {};
  if (body.name !== undefined) {
    const name = String(body.name).trim().slice(0, 60);
    if (!name) throw new HttpError(400, 'Nom requis');
    const clash = await col.favorites().findOne({ userId, name, _id: { $ne: _id } });
    if (clash) throw new HttpError(409, `« ${name} » existe déjà`);
    set.name = name;
  }
  if (/^#[0-9a-f]{6}$/i.test(body.color ?? '')) set.color = body.color;
  if (body.emoji !== undefined) set.emoji = String(body.emoji).slice(0, 4);
  if (Number.isFinite(Number(body.order))) set.order = Number(body.order);

  const fav = await col.favorites().findOneAndUpdate({ _id, userId }, { $set: set }, { returnDocument: 'after' });
  if (!fav) throw new HttpError(404, 'Favori introuvable');
  invalidateStats(userId);
  return fav;
}
