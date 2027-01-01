import { col } from '../../../core/database/collections.js';
import { binderAtLevel } from '../../binders/domain/physicalBinder.js';
import { goalInfo } from '../../series/domain/goals.js';
import { visibleSeriesFilter } from '../../series/domain/visibility.js';

const SHEET = { name: 1, code: 1, setNumber: 1, language: 1, categoryId: 1, ownerId: 1, goals: 1, updatedAt: 1, totalCards: 1 };
const STATE = { seriesId: 1, tracked: 1, alias: 1, runs: 1, binder: 1, goal: 1, updatedAt: 1, 'stats.ownedDistinct': 1, 'stats.ownedQty': 1 };

// Un lien signé vit 24 heures au moins : les visuels d'une série privée se redemandent deux fois par jour.
const HALF_DAY = 12 * 3600 * 1000;
const FORMAT = 1;

/**
 * Change dès que la collection, les réglages ou le catalogue de cette série
 * changent : toute écriture repasse par ses compteurs, qui datent `userSeries`.
 */
function stampOf(series, state) {
  const parts = [FORMAT, Number(state.updatedAt ?? 0), Number(series.updatedAt ?? 0)];
  if (series.ownerId) parts.push(Math.floor(Date.now() / HALF_DAY));
  return parts.map((part) => part.toString(36)).join('.');
}

/** Les séries qu'on suit, et celles dont on a au moins une carte : `[{ series, state, stamp, goal, binder }]`. */
export async function bookSeries({ userId, categoryId = null, seriesIds = null }) {
  const states = await col.userSeries().find({
    userId,
    ...(categoryId ? { categoryId } : {}),
    ...(seriesIds ? { seriesId: { $in: seriesIds } } : {}),
    $or: [{ tracked: true }, { 'stats.ownedQty': { $gt: 0 } }],
  }, { projection: STATE }).sort({ name: 1, _id: 1 }).toArray();
  const sheets = states.length
    ? await col.series().find({ ...visibleSeriesFilter(userId), _id: { $in: states.map((s) => s.seriesId) } }, { projection: SHEET }).toArray()
    : [];
  const byId = new Map(sheets.map((s) => [String(s._id), s]));
  return states.filter((state) => byId.has(String(state.seriesId))).map((state) => {
    const series = byId.get(String(state.seriesId));
    return {
      series,
      state,
      stamp: stampOf(series, state),
      goal: (series.goals ?? []).some((g) => g.key === state.goal) ? goalInfo(state.goal) : null,
      binder: binderAtLevel(state),
    };
  });
}
