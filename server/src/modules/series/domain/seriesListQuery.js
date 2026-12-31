import { escapeRegex } from '../../../core/text.js';
import { visibleSeriesFilter } from './visibility.js';

/** Tris servis par les compteurs du collectionneur (`userSeries`). */
export const STATE_SORTS = {
  name: { name: 1 },
  set: { setNumber: 1 },
  tracked: { name: 1 },
  completion: { 'stats.completion': -1, name: 1 },
  value: { 'stats.valueEur': -1, name: 1 },
  owned: { 'stats.ownedQty': -1, name: 1 },
  recent: { updatedAt: -1 },
};

/** Tris du catalogue. */
export const SERIES_SORTS = {
  name: { name: 1 },
  set: { setNumber: 1 },
  release: { releaseDate: -1, name: 1 },
};

/** Tris où les séries du collectionneur passent devant le reste du catalogue. */
export const STAT_SORTS = ['completion', 'value', 'owned', 'recent'];

const STARTED = { 'stats.ownedDistinct': { $gt: 0 }, 'stats.missing': { $gt: 0 } };
const COMPLETE = { 'stats.missing': 0, totalCards: { $gt: 0 } };

/** Les deux filtres d'une même demande : sur le catalogue, et sur les séries du collectionneur. */
export function seriesListFilters({ userId, categoryId }, query) {
  const common = {
    ...(categoryId ? { categoryId } : {}),
    ...(query.language ? { language: String(query.language).toUpperCase() } : {}),
  };
  const rx = query.q ? new RegExp(escapeRegex(String(query.q)), 'i') : null;
  const named = rx ? [{ name: rx }, { setNumber: rx }, { code: rx }] : null;
  return {
    seriesFilter: { ...visibleSeriesFilter(userId), ...common, ...(named ? { $and: [{ $or: named }] } : {}) },
    stateFilter: { userId, ...common, ...(named ? { $or: [...named, { alias: rx }] } : {}) },
  };
}

/** « Mes séries » : ce que la demande restreint aux séries suivies, favorites, commencées ou complètes ; null sinon. */
export function ownSeriesFilter(query) {
  const tracked = query.tracked === 'true';
  const starred = query.starred === 'true';
  if (!tracked && !starred && query.status !== 'started' && query.status !== 'complete') return null;
  return {
    ...(tracked ? { tracked: true } : {}),
    ...(starred ? { 'starred.0': { $exists: true } } : {}),
    ...(query.status === 'started' ? STARTED : {}),
    ...(query.status === 'complete' ? COMPLETE : {}),
    ...(query.status === 'empty' ? { 'stats.ownedDistinct': { $in: [0, null] } } : {}),
  };
}
