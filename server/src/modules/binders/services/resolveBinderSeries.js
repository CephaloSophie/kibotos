import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { categoriesById } from '../../categories/services/categoriesCache.js';
import { visibleSeriesFilter } from '../../series/domain/visibility.js';
import { importSeries } from '../../series/services/importSeries.js';

async function categoryOf(slug, activeCategoryId) {
  const categories = await categoriesById();
  const named = [...categories.values()].find((c) => c.status === 'published' && c.slug === slug);
  return named ?? (activeCategoryId ? categories.get(String(activeCategoryId)) : null);
}

/**
 * La série d'un classeur importé, parmi celles que le compte voit : le
 * catalogue d'abord, puis ses séries privées. Une série privée absente est
 * **recréée** depuis la `definition` que porte le fichier.
 */
export async function resolveBinderSeries(payload, { user, activeCategoryId }) {
  const setNumber = String(payload.series.setNumber);
  const language = String(payload.series.language ?? 'FR').toUpperCase();
  const category = await categoryOf(payload.series.category, activeCategoryId);

  const filter = { $and: [visibleSeriesFilter(user._id), { setNumber, language }] };
  if (category) filter.categoryId = category._id;
  const candidates = await col.series().find(filter).limit(5).toArray();
  const found = candidates.find((s) => !s.ownerId) ?? candidates.find((s) => String(s.ownerId) === String(user._id));
  if (found) return { series: found, created: false };

  if (!payload.definition) {
    throw new HttpError(404, `La série « ${payload.series.name ?? setNumber} » n'existe pas ici, et le classeur ne contient pas sa définition`);
  }
  if (!category || category.status !== 'published') {
    throw new HttpError(400, 'Choisissez une catégorie pour recréer cette série privée');
  }
  const { series } = await importSeries(payload.definition, null, 'merge', {
    ownerId: user._id, categoryId: category._id, actor: user,
  });
  return { series, created: true };
}
