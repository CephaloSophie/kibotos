import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { visibleSeriesFilter } from '../../series/domain/visibility.js';

/** Les séries visibles que désigne « 103 » ou « DLR », celles que le compte suit en tête. */
async function seriesNamed(token, { userId, categoryId }) {
  const named = [{ setNumber: token }, { code: token.toUpperCase() }, { printedTotal: Number(token) || -1 }];
  const found = await col.series().find({
    $and: [visibleSeriesFilter(userId), { $or: named }],
    ...(categoryId ? { categoryId } : {}),
  }).sort({ name: 1, _id: 1 }).limit(10).toArray();
  const tracked = new Set((await col.userSeries().distinct('seriesId', {
    userId, tracked: true, seriesId: { $in: found.map((s) => s._id) },
  })).map(String));
  return found.map((s) => ({ ...s, tracked: tracked.has(String(s._id)) }))
    .sort((a, b) => Number(b.tracked) - Number(a.tracked));
}

/**
 * La série d'une référence. À plusieurs, celle du contexte l'emporte, puis la
 * seule que le compte suit ; sinon `candidates` les rend toutes, à choisir.
 */
export async function seriesForReference(token, scope, contextId) {
  const found = await seriesNamed(String(token), scope);
  if (!found.length) throw new HttpError(404, `Aucune série « ${token} » importée`);
  const tracked = found.filter((s) => s.tracked);
  const chosen = found.find((s) => String(s._id) === String(contextId))
    ?? (found.length === 1 ? found[0] : null)
    ?? (tracked.length === 1 ? tracked[0] : null);
  return chosen ? { seriesId: chosen._id, candidates: [] } : { seriesId: null, candidates: found };
}
