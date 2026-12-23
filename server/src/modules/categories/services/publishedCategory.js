import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';

/** Catégorie publiée : celle demandée, sinon la catégorie active, sinon la première suivie. */
export async function publishedCategory(raw, fallback) {
  const id = raw ? oid(raw, 'catégorie') : fallback;
  if (!id) throw new HttpError(400, 'Choisissez la catégorie de la série');
  const category = await col.categories().findOne({ _id: id, status: 'published' }, { projection: { _id: 1 } });
  if (!category) throw new HttpError(400, 'Catégorie inconnue');
  return category._id;
}
