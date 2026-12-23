import { col } from '../../../../core/database/collections.js';
import { HttpError } from '../../../../core/http/HttpError.js';
import { actorOf, audit } from '../../../audit/services/audit.js';
import { forgetCategories } from '../../../categories/services/categoriesCache.js';
import { loadTarget } from '../../../review/services/reviewTarget.js';
import { rightsOn } from '../domain/categoryRights.js';

export async function deleteCategory({ user, params }) {
  const category = await loadTarget('category', params.id);
  if (!rightsOn(user, category).delete) throw new HttpError(403, 'Vous ne pouvez pas supprimer cette catégorie');
  const series = await col.series().countDocuments({ categoryId: category._id });
  if (series) throw new HttpError(409, `${series} série(s) sont rangées dans cette catégorie : déplacez-les d'abord`);

  await col.categories().deleteOne({ _id: category._id });
  await col.users().updateMany({ categoryIds: category._id }, { $pull: { categoryIds: category._id } });
  await col.users().updateMany({ activeCategoryId: category._id }, { $set: { activeCategoryId: null } });
  await col.reviews().updateMany(
    { type: 'category', targetId: category._id, status: 'pending' },
    { $set: { status: 'withdrawn', decidedAt: new Date(), decidedBy: actorOf(user) } },
  );
  forgetCategories();
  await audit(user, 'category.delete', { type: 'category', id: category._id, label: category.name });
  return { deleted: true };
}
