import { col } from '../../../core/database/collections.js';

export async function listTags({ user }) {
  // distinct() s'appuie sur l'index { userId, tags } ; chaque comptage aussi.
  const userId = user._id;
  const names = (await col.items().distinct('tags', { userId })).filter(Boolean).slice(0, 200);
  const counts = await Promise.all(names.map((name) => col.items().countDocuments({ userId, tags: name })));
  const data = names
    .map((name, i) => ({ name, count: counts[i] }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'fr'));
  return { data };
}
