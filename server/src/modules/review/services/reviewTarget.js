import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { forgetCategories } from '../../categories/services/categoriesCache.js';
import { refreshSeriesCatalog } from '../../series/services/catalogStats.js';

export const collectionOf = (type) => (type === 'category' ? col.categories() : col.series());

export async function loadTarget(type, id) {
  const doc = await collectionOf(type).findOne({ _id: oid(id, type === 'category' ? 'catégorie' : 'série') });
  if (!doc || (type === 'series' && doc.ownerId)) {
    throw new HttpError(404, type === 'category' ? 'Catégorie introuvable' : 'Série introuvable');
  }
  return doc;
}

/** Rend publique une série du catalogue : ses cartes deviennent visibles. */
export async function publishTarget(type, target, signature, now) {
  await collectionOf(type).updateOne({ _id: target._id }, {
    $set: { status: 'published', publishedAt: now, publishedBy: signature, updatedAt: now, updatedBy: signature },
    $unset: { review: '' },
  });
  if (type === 'series') {
    await col.cards().updateMany({ seriesId: target._id }, { $set: { published: true } });
    await refreshSeriesCatalog(target._id);
  } else {
    forgetCategories();
  }
}
