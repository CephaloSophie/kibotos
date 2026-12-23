import { forgetCategories } from '../../../categories/services/categoriesCache.js';
import { publishDirectly } from '../../../review/services/publishDirectly.js';

export async function publishCategory({ user, params }) {
  await publishDirectly(user, 'category', params.id);
  forgetCategories();
  return { ok: true };
}
