import { col } from '../../../../core/database/collections.js';
import { HttpError } from '../../../../core/http/HttpError.js';
import { actorOf, audit } from '../../../audit/services/audit.js';
import { can } from '../../../auth/domain/roles.js';
import { forgetCategories } from '../../../categories/services/categoriesCache.js';
import { submitForReview } from '../../../review/services/submitForReview.js';
import { readFields } from '../domain/categoryFields.js';
import { rightsOn } from '../domain/categoryRights.js';

export async function createCategory({ user, body }) {
  if (!can(user, 'category.propose')) throw new HttpError(403, 'Droits insuffisants');
  const fields = readFields(body ?? {});
  if (!fields.name) throw new HttpError(400, 'Donnez un nom à la catégorie');
  if (await col.categories().findOne({ slug: fields.slug }, { projection: { _id: 1 } })) {
    throw new HttpError(409, `Une catégorie « ${fields.slug} » existe déjà`);
  }

  const now = new Date();
  const signature = actorOf(user);
  const direct = can(user, 'category.manage') && body?.publish !== false;
  const doc = {
    description: null, publisher: null, icon: null, color: null, order: 100,
    ...fields,
    status: direct ? 'published' : 'draft',
    createdAt: now,
    updatedAt: now,
    createdBy: signature,
    updatedBy: signature,
    ...(direct ? { publishedAt: now, publishedBy: signature } : {}),
  };
  const { insertedId } = await col.categories().insertOne(doc);
  forgetCategories();
  await audit(user, direct ? 'category.publish' : 'category.create', { type: 'category', id: insertedId, label: doc.name });

  // Une proposition part en validation dans la foulée si un validateur est donné.
  if (!direct && body?.assignedTo) {
    await submitForReview(user, 'category', insertedId, { assignedTo: body.assignedTo, message: body.message });
  }
  const fresh = await col.categories().findOne({ _id: insertedId });
  return { ...fresh, rights: rightsOn(user, fresh) };
}
