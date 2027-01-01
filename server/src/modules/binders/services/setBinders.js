import { ObjectId } from 'mongodb';
import { invalidateStats } from '../../../core/cache/statsCache.js';
import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { MAX_LEVELS } from '../../series/domain/levels.js';
import { binderAtLevel, mergeBinder } from '../domain/physicalBinder.js';
import { BINDER_QUOTA_MAX } from './binderQuota.js';

function parseTargets(raw) {
  if (!Array.isArray(raw) || !raw.length || raw.length > BINDER_QUOTA_MAX) {
    throw new HttpError(400, `De 1 à ${BINDER_QUOTA_MAX} classeurs à la fois`);
  }
  const levelsOf = new Map();
  for (const target of raw) {
    const level = target?.level ?? 1;
    if (!ObjectId.isValid(target?.id) || !Number.isInteger(level) || level < 1 || level > MAX_LEVELS) {
      throw new HttpError(400, 'Un classeur se désigne par { id, level }');
    }
    const id = String(target.id);
    levelsOf.set(id, new Set([...(levelsOf.get(id) ?? []), level]));
  }
  return levelsOf;
}

/** Ce qui se règle sur plusieurs classeurs : leur forme et leur place, jamais les pochettes de l'un d'eux. */
function parseChange(raw) {
  const { arrangements, ...change } = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  if (arrangements !== undefined || !Object.keys(change).length) {
    throw new HttpError(400, '« binder » dit ce qui change : format, feuilles, couleur des pages, emplacement…');
  }
  return change;
}

/** Donne la même forme ou le même emplacement à plusieurs classeurs : cinq cents ne se règlent pas un par un. */
export async function setBinders({ user, body }) {
  const levelsOf = parseTargets(body?.binders);
  const change = parseChange(body?.binder);
  const states = await col.userSeries().find(
    { userId: user._id, tracked: true, seriesId: { $in: [...levelsOf.keys()].map((id) => new ObjectId(id)) } },
    { projection: { seriesId: 1, runs: 1, binder: 1, binders: 1 } },
  ).toArray();

  const done = states.flatMap((state) => [...levelsOf.get(String(state.seriesId))]
    .filter((level) => level <= (state.runs ?? 1))
    .map((level) => ({ state, level, binder: mergeBinder(binderAtLevel(state, level), change) })));
  if (!done.length) throw new HttpError(404, 'Aucun de ces classeurs n\'est à vous');

  const updatedAt = new Date();
  await col.userSeries().bulkWrite(done.map(({ state, level, binder }) => ({
    updateOne: { filter: { _id: state._id, userId: user._id }, update: { $set: { [level > 1 ? `binders.${level}` : 'binder']: binder, updatedAt } } },
  })), { ordered: false });
  invalidateStats(user._id);
  return { data: done.map(({ state, level, binder }) => ({ id: state.seriesId, level, binder })) };
}
