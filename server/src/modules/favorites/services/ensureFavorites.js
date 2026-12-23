import { col } from '../../../core/database/collections.js';
import { normalize } from '../../../core/text.js';

/**
 * Les listes de favoris d'un compte, celles qui manquent créées au passage.
 *
 * @returns {(name: string) => ObjectId | undefined} l'identifiant d'une liste, par son nom
 */
export async function ensureFavorites(userId, wanted) {
  const existing = await col.favorites().find({ userId }).toArray();
  const idByName = new Map(existing.map((list) => [normalize(list.name), list._id]));
  for (const list of wanted) {
    if (!list?.name || idByName.has(normalize(list.name))) continue;
    const { insertedId } = await col.favorites().insertOne({
      userId,
      name: String(list.name).slice(0, 60),
      emoji: list.emoji ?? '★',
      color: list.color ?? '#f5b301',
      createdAt: new Date(),
    });
    idByName.set(normalize(list.name), insertedId);
  }
  return (name) => idByName.get(normalize(name));
}
