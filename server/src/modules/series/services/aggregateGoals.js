import { col } from '../../../core/database/collections.js';
import { heldVersions } from '../domain/goalQuery.js';

const asked = { $ifNull: ['$goals.v', []] };

/** Tirages demandés et détenus ; 1 quand l'objectif ne regarde pas les tirages. */
const heldCount = {
  $cond: [{ $gt: [{ $size: asked }, 1] }, { $size: { $setIntersection: ['$held', asked] } }, 1],
};

/**
 * Lignes brutes de la progression : pour chaque groupe et objectif, combien de
 * cartes sont détenues `q` fois et apportent `held` tirages demandés.
 *
 * @returns {Promise<Map<string, object[]>>} par clé de groupe, pour `buildGoalStats`
 */
export async function aggregateGoals(match, groupKey) {
  const rows = await col.items().aggregate([
    { $match: { ...match, 'card.goals.0': { $exists: true } } },
    { $project: { k: groupKey, quantity: 1, goals: '$card.goals', held: heldVersions('$copies', '$card.versions') } },
    { $unwind: '$goals' },
    { $group: { _id: { k: '$k', goal: '$goals.k', q: '$quantity', held: heldCount }, cards: { $sum: 1 } } },
  ], { allowDiskUse: true }).toArray();

  const byKey = new Map();
  for (const { _id, cards } of rows) {
    const key = String(_id.k);
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push({ goal: _id.goal, q: _id.q ?? 0, held: _id.held, cards });
  }
  return byKey;
}
