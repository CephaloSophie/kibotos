import { isDeepStrictEqual } from 'node:util';
import { bulkWrite } from '../../../core/database/bulkWrite.js';
import { col } from '../../../core/database/collections.js';
import { assertGoalsMatch, countGoals, goalMembership, parseGoals } from '../domain/goals.js';

const goalCards = (seriesId, fields = {}) => col.cards()
  .find({ seriesId }, { projection: { index: 1, versions: 1, ...fields } }).toArray();

/**
 * Des objectifs reçus, contrôlés avant toute écriture : bien formés, et chacun
 * désigne au moins une carte de la série (`arriving` : celles d'un import).
 */
export async function readGoals(raw, seriesId, arriving = []) {
  const goals = parseGoals(raw);
  assertGoalsMatch(goals, [...arriving, ...(seriesId ? await goalCards(seriesId) : [])]);
  return goals;
}

/**
 * Recopie l'appartenance sur les cartes et dans les collections, et les totaux
 * sur la série. Appelée par `refreshSeriesTotals`, donc après chaque écriture
 * du catalogue : une carte ajoutée entre d'elle-même dans les objectifs qui la
 * demandent. N'écrit que ce qui change.
 */
export async function syncSeriesGoals(seriesId) {
  const series = await col.series().findOne({ _id: seriesId }, { projection: { goals: 1, goalCounts: 1 } });
  const goals = series?.goals ?? [];
  if (!goals.length && !series?.goalCounts) return;

  const cards = await goalCards(seriesId, { goals: 1 });
  const membershipOf = goalMembership(goals);
  const changed = cards.map((card) => ({ card, next: membershipOf(card) }))
    .filter(({ card, next }) => !isDeepStrictEqual(next, card.goals ?? []));

  await bulkWrite(col.cards(), changed.map(({ card, next }) => ({
    updateOne: { filter: { _id: card._id }, update: { $set: { goals: next } } },
  })));
  await bulkWrite(col.items(), changed.map(({ card, next }) => ({
    updateMany: { filter: { cardId: card._id }, update: { $set: { 'card.goals': next } } },
  })));
  await col.series().updateOne({ _id: seriesId }, goals.length
    ? { $set: { goalCounts: countGoals(goals, cards) } }
    : { $unset: { goalCounts: '' } });
}
