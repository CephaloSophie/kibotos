import { col } from '../../../../core/database/collections.js';
import { HttpError } from '../../../../core/http/HttpError.js';
import { actorOf, audit, diff } from '../../../audit/services/audit.js';
import { forgetCategories } from '../../../categories/services/categoriesCache.js';
import { loadTarget } from '../../../review/services/reviewTarget.js';
import { readFields } from '../domain/categoryFields.js';
import { rightsOn } from '../domain/categoryRights.js';

export async function updateCategory({ user, params, body }) {
  const category = await loadTarget('category', params.id);
  if (!rightsOn(user, category).edit) throw new HttpError(403, 'Vous ne pouvez pas modifier cette catégorie');
  const next = readFields(body ?? {}, category);
  if (next.slug && next.slug !== category.slug
    && await col.categories().findOne({ slug: next.slug, _id: { $ne: category._id } }, { projection: { _id: 1 } })) {
    throw new HttpError(409, `Une catégorie « ${next.slug} » existe déjà`);
  }
  const changes = diff(category, { ...category, ...next }, ['name', 'slug', 'publisher', 'description', 'icon', 'color', 'order']);
  if (!changes.length) return { ...category, rights: rightsOn(user, category) };

  await col.categories().updateOne({ _id: category._id }, {
    $set: { ...next, updatedAt: new Date(), updatedBy: actorOf(user) },
  });
  forgetCategories();
  await audit(user, 'category.update', { type: 'category', id: category._id, label: next.name ?? category.name }, { changes });
  const fresh = await col.categories().findOne({ _id: category._id });
  return { ...fresh, rights: rightsOn(user, fresh) };
}
