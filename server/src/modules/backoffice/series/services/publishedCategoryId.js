import { col } from '../../../../core/database/collections.js';
import { oid } from '../../../../core/database/objectId.js';
import { HttpError } from '../../../../core/http/HttpError.js';

/** Catégorie existante et publiée : une série ne se range pas dans une catégorie en attente. */
export async function publishedCategoryId(raw) {
  const id = oid(raw, 'catégorie');
  const category = await col.categories().findOne({ _id: id, status: 'published' }, { projection: { _id: 1 } });
  if (!category) throw new HttpError(400, 'Choisissez une catégorie publiée');
  return id;
}
