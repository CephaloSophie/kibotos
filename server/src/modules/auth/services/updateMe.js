import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { normalize } from '../../../core/text.js';
import { publicUser } from '../../users/domain/publicUser.js';
import { forgetUser } from './sessions.js';

/**
 * Profil et préférences : nom affiché, e-mail, catégories suivies, catégorie
 * active. Les catégories proposées sont celles publiées par l'administration.
 */
export async function updateMe({ user: requestUser, body }) {
  const set = { updatedAt: new Date() };

  if (body.displayName !== undefined) {
    const name = String(body.displayName ?? '').trim().slice(0, 60);
    if (!name) throw new HttpError(400, 'Le nom affiché ne peut pas être vide');
    set.displayName = name;
    set.searchName = normalize(name);
  }

  if (body.email !== undefined) {
    const email = String(body.email ?? '').trim().toLowerCase();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Adresse e-mail invalide');
    set.email = email || null;
  }

  let categoryIds = requestUser.categoryIds ?? [];
  if (body.categoryIds !== undefined) {
    if (!Array.isArray(body.categoryIds)) throw new HttpError(400, '« categoryIds » doit être une liste');
    const wanted = [...new Set(body.categoryIds.map(String))].slice(0, 50).map((id) => oid(id, 'catégorie'));
    const found = await col.categories().find(
      { _id: { $in: wanted }, status: 'published' },
      { projection: { _id: 1 } },
    ).toArray();
    const known = new Set(found.map((c) => String(c._id)));
    categoryIds = wanted.filter((id) => known.has(String(id)));
    set.categoryIds = categoryIds;
  }

  if (body.activeCategoryId !== undefined) {
    const raw = body.activeCategoryId;
    if (raw === null || raw === '' || raw === 'all') {
      set.activeCategoryId = null;
    } else {
      const id = oid(raw, 'catégorie');
      if (!categoryIds.some((c) => String(c) === String(id))) {
        throw new HttpError(400, 'Ajoutez d\'abord cette catégorie à vos collections');
      }
      set.activeCategoryId = id;
    }
  } else if (set.categoryIds && requestUser.activeCategoryId
    && !categoryIds.some((c) => String(c) === String(requestUser.activeCategoryId))) {
    set.activeCategoryId = categoryIds[0] ?? null;
  }

  let user;
  try {
    user = await col.users().findOneAndUpdate(
      { _id: requestUser._id },
      { $set: set },
      { returnDocument: 'after', projection: { passwordHash: 0 } },
    );
  } catch (err) {
    if (err?.code === 11000) throw new HttpError(409, 'Cette adresse e-mail est déjà utilisée');
    throw err;
  }
  forgetUser(requestUser._id);
  return { user: publicUser(user) };
}
