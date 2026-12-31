import { col } from '../../../core/database/collections.js';

const FIELDS = {
  seriesId: 1, name: 1, alias: 1, setNumber: 1, totalCards: 1, runs: 1,
  'stats.ownedDistinct': 1, 'stats.ownedQty': 1, 'stats.completion': 1, 'stats.valueEur': 1, 'stats.missing': 1, 'stats.extraCopies': 1,
};

/** Les séries suivies les plus avancées, pour le tableau de bord d'ensemble. */
export async function trackedSummaries({ userId, categoryId }) {
  const rows = await col.userSeries()
    .find({ userId, tracked: true, ...(categoryId ? { categoryId } : {}) }, { projection: FIELDS })
    .sort({ 'stats.completion': -1, _id: 1 })
    .limit(8)
    .toArray();
  return rows.map((s) => ({
    _id: s.seriesId,
    name: s.name,
    alias: s.alias ?? null,
    setNumber: s.setNumber,
    totalCards: s.totalCards ?? 0,
    runs: s.runs ?? 1,
    owned: s.stats?.ownedDistinct ?? 0,
    copies: s.stats?.ownedQty ?? 0,
    missing: s.stats?.missing ?? 0,
    extraCopies: s.stats?.extraCopies ?? 0,
    completion: s.stats?.completion ?? 0,
    valueEur: s.stats?.valueEur ?? 0,
  }));
}
