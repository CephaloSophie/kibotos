import { col } from '../../../core/database/collections.js';

let categoriesCache = { at: 0, list: [] };

/** Catégories (toutes), gardées 30 s : elles changent rarement. */
export async function categoriesById() {
  if (Date.now() - categoriesCache.at > 30_000) {
    categoriesCache = {
      at: Date.now(),
      list: await col.categories().find({}, {
        projection: { name: 1, slug: 1, publisher: 1, icon: 1, color: 1, status: 1, order: 1 },
      }).toArray(),
    };
  }
  return new Map(categoriesCache.list.map((c) => [String(c._id), c]));
}

export function forgetCategories() {
  categoriesCache = { at: 0, list: [] };
}

/** Ajoute `category: { _id, name, slug, icon, color }` à chaque série. */
export async function attachCategories(seriesList) {
  const map = await categoriesById();
  return seriesList.map((s) => {
    const c = s.categoryId ? map.get(String(s.categoryId)) : null;
    return { ...s, category: c ? { _id: c._id, name: c.name, slug: c.slug, icon: c.icon ?? null, color: c.color ?? null } : null };
  });
}
