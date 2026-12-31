import { percent1 } from '../../../core/numbers.js';
import { goalInfo } from './goals.js';
import { MAX_LEVELS } from './levels.js';

const sum = (rows, value) => rows.reduce((total, row) => total + value(row), 0);

/**
 * `levels[n]` suit la règle des niveaux : le classeur n compte les cartes
 * détenues au moins n fois. Les tirages ne se comptent que dans le premier
 * classeur — un deuxième exemplaire d'une reverse n'est rangé nulle part à la
 * main, personne ne peut dire dans quel classeur il va.
 */
function goalLevels(rows, count, owned) {
  const highest = Math.min(MAX_LEVELS, rows.reduce((max, row) => Math.max(max, row.q), 0));
  return Array.from({ length: highest }, (_, i) => {
    const level = i + 1;
    const have = level === 1 ? owned : sum(rows, (row) => (row.q >= level ? row.cards : 0));
    const total = level === 1 ? count.total : count.cards;
    return { level, owned: have, total, completion: percent1(have, total) };
  });
}

/**
 * Progression par objectif : `{ principal: { cards, total, owned, missing,
 * completion, levels } }`.
 *
 * @param rows  [{ goal, q, held, cards }] : `cards` cartes de cet objectif sont
 *              détenues `q` fois et apportent chacune `held` tirages demandés
 *              (services/aggregateGoals.js)
 */
export function buildGoalStats(series, rows = []) {
  const counted = (series?.goals ?? []).filter((goal) => series.goalCounts?.[goal.key]);
  return Object.fromEntries(counted.map(({ key }) => {
    const count = series.goalCounts[key];
    const mine = rows.filter((row) => row.goal === key && row.q > 0);
    const owned = sum(mine, (row) => row.held * row.cards);
    return [key, {
      cards: count.cards,
      total: count.total,
      owned,
      missing: Math.max(0, count.total - owned),
      completion: percent1(owned, count.total),
      levels: goalLevels(mine, count, owned),
    }];
  }));
}

/** Les objectifs d'une série tels qu'un écran les lit : nom, règle, progression du collectionneur. */
export function goalsForUser(series, stats) {
  const fresh = buildGoalStats(series);
  return (series?.goals ?? []).filter((goal) => fresh[goal.key]).map((goal) => {
    const { name, short } = goalInfo(goal.key);
    const mine = stats?.goals?.[goal.key];
    return {
      key: goal.key,
      name,
      short,
      note: goal.note ?? null,
      range: goal.cards,
      versions: goal.versions ?? null,
      // Un objectif redéfini depuis le dernier calcul ne garde pas l'ancienne progression.
      ...(mine?.total === fresh[goal.key].total ? mine : fresh[goal.key]),
    };
  });
}
