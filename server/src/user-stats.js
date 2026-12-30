import { col } from './db.js';
import { buildStats, oid } from './lib.js';
import { invalidateStats } from './cache.js';
import { syncSeriesIdentifiers } from './identifiers.js';
import { aggregateGoals, buildGoalStats, syncSeriesGoals } from './goals.js';

/**
 * Compteurs d'une série **pour un collectionneur**.
 *
 * Ils vivent dans `userSeries`, une ligne par (collectionneur, série), à côté
 * de ses réglages (suivi, surnom, niveaux, classeur, couleur). La série du
 * catalogue, elle, ne porte que ce qui est vrai pour tout le monde : son nombre
 * de cartes et la valeur de son catalogue.
 *
 * La ligne recopie aussi le nom, le code et la catégorie de la série : « Mes
 * séries » se trie et se filtre alors sur un seul index, sans jointure.
 */

const OWNED_GROUP = {
  ownedDistinct: { $sum: 1 },
  ownedQty: { $sum: '$quantity' },
  singles: { $sum: { $cond: [{ $eq: ['$quantity', 1] }, 1, 0] } },
  duplicatedCards: { $sum: { $cond: [{ $gt: ['$quantity', 1] }, 1, 0] } },
  duplicatedCopies: { $sum: { $cond: [{ $gt: ['$quantity', 1] }, '$quantity', 0] } },
  extraCopies: { $sum: { $max: [{ $subtract: ['$quantity', 1] }, 0] } },
  valueEur: { $sum: { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] } },
  duplicatedValueEur: {
    $sum: {
      $cond: [
        { $gt: ['$quantity', 1] },
        { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] },
        0,
      ],
    },
  },
};

const SERIES_MIRROR = {
  categoryId: 1, name: 1, setNumber: 1, code: 1, language: 1, totalCards: 1,
  catalogValueEur: 1, ownerId: 1, releaseDate: 1, goals: 1, goalCounts: 1,
};

/** Champs de la série recopiés sur la ligne du collectionneur. */
export const seriesMirror = (series) => ({
  categoryId: series.categoryId ?? null,
  name: series.name,
  setNumber: series.setNumber,
  code: series.code ?? null,
  language: series.language ?? null,
  totalCards: series.totalCards ?? 0,
  custom: !!series.ownerId,
});

/** Réglages par défaut d'une série tant que le collectionneur n'y a pas touché. */
export const USER_SERIES_DEFAULTS = {
  tracked: false,
  trackedAt: null,
  alias: null,
  runs: 1,
  runLabels: {},
  binder: null,
  theme: null,
  goal: null,
  notes: null,
};

const statsFor = (series, owned, histogram, goalRows) => buildStats({
  ...(owned ?? {}),
  total: series.totalCards ?? 0,
  catalogValueEur: series.catalogValueEur ?? 0,
  histogram: histogram ?? [],
  goals: buildGoalStats(series, goalRows),
});

/**
 * Recalcule les compteurs d'une série pour un collectionneur.
 * La ligne n'est créée que s'il possède au moins une carte de la série.
 */
export async function refreshUserSeriesStats(userId, seriesId) {
  const _id = oid(seriesId, 'série');
  const series = await col.series().findOne({ _id }, { projection: SERIES_MIRROR });
  if (!series) return null;

  const match = { userId, seriesId: _id };
  const [histRows, ownedRows, goalRows] = await Promise.all([
    col.items().aggregate([
      { $match: match },
      { $group: { _id: '$quantity', cards: { $sum: 1 }, value: { $sum: { $ifNull: ['$card.priceEur', 0] } } } },
    ]).toArray(),
    col.items().aggregate([{ $match: match }, { $group: { _id: null, ...OWNED_GROUP } }]).toArray(),
    series.goals?.length ? aggregateGoals(match, '$seriesId') : null,
  ]);

  const owned = ownedRows[0];
  const histogram = histRows.map((h) => ({ q: h._id ?? 0, cards: h.cards, value: h.value ?? 0 }));
  const stats = statsFor(series, owned, histogram, goalRows?.get(String(_id)));
  const now = new Date();

  await col.userSeries().updateOne(
    { userId, seriesId: _id },
    {
      $set: { ...seriesMirror(series), stats, statsAt: now, updatedAt: now },
      $setOnInsert: { ...USER_SERIES_DEFAULTS, createdAt: now },
    },
    { upsert: (owned?.ownedQty ?? 0) > 0 },
  );
  invalidateStats(userId);
  return stats;
}

export async function refreshUserSeriesStatsMany(userId, seriesIds) {
  const unique = [...new Set(seriesIds.filter(Boolean).map((id) => String(id)))];
  for (const id of unique) await refreshUserSeriesStats(userId, id);
}

/** Agrège possession, histogramme et objectifs, groupés par la clé donnée. */
async function aggregateOwned(match, groupKey) {
  const [owned, hist, goalsByKey] = await Promise.all([
    col.items().aggregate([
      { $match: match },
      { $group: { _id: groupKey, ...OWNED_GROUP } },
    ], { allowDiskUse: true }).toArray(),
    col.items().aggregate([
      { $match: match },
      {
        $group: {
          _id: { k: groupKey, q: '$quantity' },
          cards: { $sum: 1 },
          value: { $sum: { $ifNull: ['$card.priceEur', 0] } },
        },
      },
    ], { allowDiskUse: true }).toArray(),
    aggregateGoals(match, groupKey),
  ]);

  const byKey = new Map(owned.map((o) => [String(o._id), o]));
  const histByKey = new Map();
  for (const row of hist) {
    const key = String(row._id.k);
    if (!histByKey.has(key)) histByKey.set(key, []);
    histByKey.get(key).push({ q: row._id.q ?? 0, cards: row.cards, value: row.value ?? 0 });
  }
  return { byKey, histByKey, goalsByKey };
}

async function bulk(ops) {
  for (let i = 0; i < ops.length; i += 500) {
    await col.userSeries().bulkWrite(ops.slice(i, i + 500), { ordered: false });
  }
}

/** Toutes les séries d'un collectionneur, en deux agrégations. */
export async function recomputeUserStats(userId) {
  const { byKey, histByKey, goalsByKey } = await aggregateOwned({ userId }, '$seriesId');
  const existing = await col.userSeries().find({ userId }, { projection: { seriesId: 1 } }).toArray();
  const ids = [...new Set([...existing.map((e) => String(e.seriesId)), ...byKey.keys()])].map((id) => oid(id));
  const series = await col.series().find({ _id: { $in: ids } }, { projection: SERIES_MIRROR }).toArray();
  const now = new Date();

  const ops = series.map((s) => {
    const key = String(s._id);
    const owned = byKey.get(key);
    return {
      updateOne: {
        filter: { userId, seriesId: s._id },
        update: {
          $set: { ...seriesMirror(s), stats: statsFor(s, owned, histByKey.get(key), goalsByKey.get(key)), statsAt: now, updatedAt: now },
          $setOnInsert: { ...USER_SERIES_DEFAULTS, createdAt: now },
        },
        upsert: (owned?.ownedQty ?? 0) > 0,
      },
    };
  });
  await bulk(ops);
  invalidateStats(userId);
  return ops.length;
}

/**
 * Une série, pour **tous** les collectionneurs qui la suivent ou en
 * possèdent : après une retouche du catalogue (carte ajoutée, prix changé).
 */
export async function recomputeSeriesForAllUsers(seriesId) {
  const _id = oid(seriesId, 'série');
  const series = await col.series().findOne({ _id }, { projection: SERIES_MIRROR });
  if (!series) return 0;

  const { byKey, histByKey, goalsByKey } = await aggregateOwned({ seriesId: _id }, '$userId');
  const followers = await col.userSeries().find({ seriesId: _id }, { projection: { userId: 1 } }).toArray();
  const userIds = [...new Set([...followers.map((f) => String(f.userId)), ...byKey.keys()])];
  const now = new Date();

  const ops = userIds.map((key) => {
    const owned = byKey.get(key);
    return {
      updateOne: {
        filter: { userId: oid(key), seriesId: _id },
        update: {
          $set: { ...seriesMirror(series), stats: statsFor(series, owned, histByKey.get(key), goalsByKey.get(key)), statsAt: now, updatedAt: now },
          $setOnInsert: { ...USER_SERIES_DEFAULTS, createdAt: now },
        },
        upsert: (owned?.ownedQty ?? 0) > 0,
      },
    };
  });
  await bulk(ops);
  invalidateStats();
  return ops.length;
}

/**
 * Remet à jour ce qu'une série dit d'elle-même (nombre de cartes, valeur du
 * catalogue), puis les compteurs de chaque collectionneur concerné.
 */
export async function refreshSeriesCatalog(seriesId) {
  const _id = oid(seriesId, 'série');
  // Appelée après chaque écriture du catalogue : l'identifiant suit le code,
  // la langue et les numéros, quel que soit le chemin de la modification.
  await syncSeriesIdentifiers(_id);
  await syncSeriesGoals(_id);
  const [row] = await col.cards().aggregate([
    { $match: { seriesId: _id } },
    { $group: { _id: null, total: { $sum: 1 }, value: { $sum: { $ifNull: ['$priceEur', 0] } } } },
  ]).toArray();
  await col.series().updateOne({ _id }, {
    $set: {
      totalCards: row?.total ?? 0,
      catalogValueEur: Math.round((row?.value ?? 0) * 100) / 100,
    },
  });
  return recomputeSeriesForAllUsers(_id);
}

/** Tout, pour tout le monde : séries du catalogue puis chaque collectionneur. */
export async function recomputeAllStats() {
  const totals = await col.cards().aggregate([
    { $group: { _id: '$seriesId', total: { $sum: 1 }, value: { $sum: { $ifNull: ['$priceEur', 0] } } } },
  ], { allowDiskUse: true }).toArray();
  const ops = totals.map((t) => ({
    updateOne: {
      filter: { _id: t._id },
      update: { $set: { totalCards: t.total, catalogValueEur: Math.round((t.value ?? 0) * 100) / 100 } },
    },
  }));
  for (let i = 0; i < ops.length; i += 500) {
    await col.series().bulkWrite(ops.slice(i, i + 500), { ordered: false });
  }

  const owners = new Set([
    ...(await col.items().distinct('userId')).filter(Boolean).map(String),
    ...(await col.userSeries().distinct('userId')).filter(Boolean).map(String),
  ]);
  for (const id of owners) await recomputeUserStats(oid(id));
  invalidateStats();
  return { series: totals.length, users: owners.size };
}
