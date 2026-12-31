import { col } from '../../../../core/database/collections.js';
import { oid } from '../../../../core/database/objectId.js';
import { HttpError } from '../../../../core/http/HttpError.js';

export async function loadPlayer(id) {
  const user = await col.users().findOne({ _id: oid(id, 'compte') }, { projection: { passwordHash: 0 } });
  if (!user) throw new HttpError(404, 'Compte introuvable');
  return user;
}

/** Taille des collections d'une page de comptes, sur les compteurs déjà tenus par série. */
export async function sizesOf(ids) {
  if (!ids.length) return new Map();
  const rows = await col.userSeries().aggregate([
    { $match: { userId: { $in: ids } } },
    { $group: { _id: '$userId', cards: { $sum: '$stats.ownedDistinct' }, copies: { $sum: '$stats.ownedQty' } } },
  ]).toArray();
  return new Map(rows.map((r) => [String(r._id), r]));
}
