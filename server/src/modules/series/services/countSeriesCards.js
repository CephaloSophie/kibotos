import { col } from '../../../core/database/collections.js';
import { itemLookup } from '../../cards/domain/itemLookup.js';
import { levelFields, ownershipFields } from '../../collection/domain/ownershipQuery.js';
import { goalCardsMatch, goalStages } from '../domain/goalQuery.js';
import { parseGoalKey } from '../domain/goals.js';
import { parseLevel } from '../domain/levels.js';
import { loadVisibleSeries } from './loadSeries.js';

const NOTHING = {
  all: 0, owned: 0, missing: 0, duplicates: 0, singles: 0,
  copies: 0, duplicatedCopies: 0, favorites: 0, tagged: 0,
};

const countIf = (condition) => ({ $sum: { $cond: [condition, 1, 0] } });
const incomplete = { $lt: ['$goalHave', '$goalNeed'] };

/**
 * Exemplaires restants à partir du niveau demandé (`levelQty`) : au niveau 2,
 * une carte détenue 2 fois en garnit l'emplacement, une carte détenue 1 fois non.
 */
const LEVEL_COUNTS = {
  all: { $sum: 1 },
  owned: countIf({ $gt: ['$levelQty', 0] }),
  missing: countIf({ $lte: ['$levelQty', 0] }),
  duplicates: countIf({ $gt: ['$levelQty', 1] }),
  singles: countIf({ $eq: ['$levelQty', 1] }),
  copies: { $sum: '$levelQty' },
  duplicatedCopies: { $sum: { $cond: [{ $gt: ['$levelQty', 1] }, '$levelQty', 0] } },
  favorites: countIf({ $gt: [{ $size: '$favoriteIds' }, 0] }),
  tagged: countIf({ $gt: [{ $size: '$tags' }, 0] }),
};

/** Face à un objectif, une carte manque aussi quand il lui reste un tirage à trouver. */
const GOAL_COUNTS = {
  missing: countIf(incomplete),
  incomplete: countIf({ $and: [{ $gt: ['$goalHave', 0] }, incomplete] }),
  goalOwned: { $sum: '$goalHave' },
  goalTotal: { $sum: '$goalNeed' },
};

/**
 * Compteurs d'une série : un par onglet de filtre, plus les mesures de
 * possession. `duplicates` compte des cartes (ce que la liste affiche) ;
 * `duplicatedCopies` compte leurs exemplaires (ce que les totaux affichent).
 *
 * Avec `goal`, tout porte sur les cartes de l'objectif, et `missing` compte ce
 * que montre l'onglet « Manquantes » : les cartes absentes **et** celles dont
 * il manque un tirage (`incomplete`, déjà comptées dans `owned`).
 */
export async function countSeriesCards({ user, query, params }) {
  const series = await loadVisibleSeries(params.id, user, { projection: { _id: 1, ownerId: 1, status: 1, goals: 1 } });
  const level = parseLevel(query.level);
  const goal = parseGoalKey(query.goal, series);

  const [row] = await col.cards().aggregate([
    { $match: { seriesId: series._id, ...goalCardsMatch(goal) } },
    itemLookup(user._id, { quantity: 1, tags: 1, favoriteIds: 1, 'copies.version': 1 }),
    { $addFields: { item: { $first: '$item' } } },
    { $addFields: ownershipFields },
    { $addFields: levelFields(level) },
    ...goalStages(goal, level),
    { $group: { _id: null, ...LEVEL_COUNTS, ...(goal ? GOAL_COUNTS : {}) } },
  ]).toArray();

  return { ...(row ?? NOTHING), level, goal };
}
