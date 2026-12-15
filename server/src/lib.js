import { ObjectId } from 'mongodb';
import { col } from './db.js';
import { invalidateStats } from './cache.js';

export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    Object.assign(this, extra);
  }
}

export const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function oid(value, label = 'identifiant') {
  if (value instanceof ObjectId) return value;
  if (typeof value === 'string' && /^[a-f\d]{24}$/i.test(value)) return new ObjectId(value);
  throw new HttpError(400, `${label} invalide`);
}

/** Minuscules sans accents, pour chercher « ekaiser » et trouver « Ékaïser ». */
export function normalize(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function pagination(query, { defaultLimit = 48, maxLimit = 200 } = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || defaultLimit;
  const limit = Math.min(maxLimit, Math.max(1, rawLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export function pageMeta({ page, limit }, total) {
  return {
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
    hasPrev: page > 1,
    hasNext: page * limit < total,
  };
}

/* ------------------------------------------------------------------ prix */

/**
 * Majoration appliquée au prix source pour obtenir la valeur retenue.
 *
 *   pc = p + (6 × p) / 10
 *
 * `p` est le prix relevé à la source (catalogue, scraping, saisie), `pc` la
 * valeur affichée et utilisée pour **toutes** les valorisations : carte, série,
 * collection, lots, doublons, inventaire.
 *
 * Le prix source est conservé dans `basePriceEur` : la majoration n'est donc
 * jamais appliquée deux fois, et un export rend bien le prix d'origine.
 */
export const PRICE_MARKUP = 6 / 10;

export function marketPrice(base) {
  if (base === null || base === undefined || base === '') return null;
  const p = Number(base);
  if (!Number.isFinite(p)) return null;
  return Math.round((p + (6 * p) / 10) * 100) / 100;
}

/** Instantané dénormalisé de la carte, stocké dans chaque ligne de collection. */
export function cardSnapshot(card) {
  return {
    name: card.name,
    searchName: card.searchName ?? normalize(card.name),
    number: card.number,
    index: card.index,
    rarity: card.rarity ?? null,
    illustrator: card.illustrator ?? null,
    priceEur: card.priceEur ?? null,
    basePriceEur: card.basePriceEur ?? null,
    image: card.image ?? null,
    remoteImage: card.remoteImage ?? null,
    versions: card.versions ?? [],
    setNumber: card.setNumber,
    seriesCode: card.seriesCode ?? null,
    seriesName: card.seriesName ?? null,
  };
}

/**
 * Recalcule les compteurs d'une série (possédées, doublons, manquantes,
 * valeur). Stockés sur la série pour que la liste reste instantanée même
 * avec des milliers de séries.
 */
export async function refreshSeriesStats(seriesId) {
  const _id = oid(seriesId, 'série');
  const series = await col.series().findOne({ _id }, { projection: { totalCards: 1 } });
  if (!series) return null;

  const histRows = await col.items()
    .aggregate([
      { $match: { seriesId: _id } },
      {
        $group: {
          _id: '$quantity',
          cards: { $sum: 1 },
          value: { $sum: { $ifNull: ['$card.priceEur', 0] } },
        },
      },
    ])
    .toArray();

  const [agg] = await col.items()
    .aggregate([
      { $match: { seriesId: _id } },
      {
        $group: {
          _id: null,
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
        },
      },
    ])
    .toArray();

  const [totalValue] = await col.cards()
    .aggregate([
      { $match: { seriesId: _id } },
      { $group: { _id: null, v: { $sum: { $ifNull: ['$priceEur', 0] } } } },
    ])
    .toArray();

  const ownedDistinct = agg?.ownedDistinct ?? 0;
  const total = series.totalCards ?? 0;

  const stats = buildStats({
    total,
    ownedDistinct,
    ownedQty: agg?.ownedQty ?? 0,
    singles: agg?.singles ?? 0,
    duplicatedCards: agg?.duplicatedCards ?? 0,
    duplicatedCopies: agg?.duplicatedCopies ?? 0,
    extraCopies: agg?.extraCopies ?? 0,
    valueEur: agg?.valueEur ?? 0,
    duplicatedValueEur: agg?.duplicatedValueEur ?? 0,
    catalogValueEur: totalValue?.v ?? 0,
    histogram: histRows.map((h) => ({ q: h._id ?? 0, cards: h.cards, value: h.value ?? 0 })),
  });

  await col.series().updateOne({ _id }, { $set: { stats, statsAt: new Date() } });
  invalidateStats();
  return stats;
}

/**
 * Nombre maximum de fois qu'une même série peut être refaite. Borne les
 * boucles de niveaux, côté serveur comme côté affichage.
 */
/*
 * Couleurs de catalogue qu'on peut donner à une série : la couverture de son
 * classeur. Le serveur ne connaît que les clés — les couleurs elles-mêmes sont
 * décrites côté client (client/src/binderThemes.js), qui doit garder la même
 * liste.
 */
export const BINDER_THEMES = [
  'classique', 'ecarlate', 'ocean', 'foret', 'soleil', 'amethyste',
  'corail', 'glace', 'nuit', 'rose', 'ardoise', 'cuivre',
];

export const MAX_LEVELS = 20;

/** Niveau demandé, ramené dans les bornes (1 par défaut). */
export function parseLevel(value) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return 1;
  return Math.min(MAX_LEVELS, Math.max(1, n));
}

/**
 * Déduit les niveaux d'une série de l'histogramme des quantités.
 *
 * Un niveau N regroupe les cartes détenues au moins N fois : c'est exactement
 * « la série faite une Nᵉ fois ». Les exemplaires remplissent donc les niveaux
 * dans l'ordre — le premier exemplaire d'une carte va au niveau 1, le deuxième
 * au niveau 2 — sans qu'aucune affectation ne soit stockée. Les cartes déjà
 * saisies alimentent les niveaux sans migration.
 *
 * @param {{q:number, cards:number, value:number}[]} histogram
 * @param {number} total  nombre de cartes au catalogue de la série
 */
export function buildLevels(histogram, total) {
  const rows = (histogram ?? []).filter((h) => Number.isFinite(h?.q) && h.q > 0);
  const maxQ = rows.reduce((m, h) => Math.max(m, h.q), 0);
  const top = Math.max(1, Math.min(maxQ, MAX_LEVELS));
  const levels = [];

  for (let level = 1; level <= top; level += 1) {
    let owned = 0;
    let value = 0;
    for (const h of rows) {
      if (h.q >= level) {
        owned += h.cards;
        value += h.value ?? 0;
      }
    }
    levels.push({
      level,
      owned,
      missing: Math.max(0, total - owned),
      completion: total ? Math.round((owned / total) * 1000) / 10 : 0,
      valueEur: Math.round(value * 100) / 100,
    });
  }

  return levels;
}

/**
 * Met en forme les compteurs d'une série ou de la collection entière.
 *
 * Vocabulaire, volontairement sans ambiguïté — les deux égalités ci-dessous
 * sont vraies partout dans l'application :
 *
 *   ownedQty      = singles + duplicatedCopies
 *   ownedDistinct = singles + duplicatedCards
 *
 * - `ownedDistinct`    : cartes différentes possédées (sert à la progression)
 * - `ownedQty`         : exemplaires détenus, doublons compris
 * - `singles`          : cartes détenues en un seul exemplaire
 * - `duplicatedCards`  : cartes détenues en deux exemplaires ou plus
 * - `duplicatedCopies` : exemplaires de ces cartes, tous comptés
 *                        (une carte en 2 exemplaires en apporte 2, pas 1)
 * - `extraCopies`      : exemplaires au-delà du premier, donnée secondaire
 * - `levels`           : une entrée par fois où la série peut être faite
 *                        (niveau N = les cartes détenues au moins N fois)
 */
export function buildStats(raw) {
  const total = raw.total ?? 0;
  const ownedDistinct = raw.ownedDistinct ?? 0;
  const round = (v) => Math.round((v ?? 0) * 100) / 100;
  const levels = buildLevels(raw.histogram ?? [], total);

  return {
    ownedDistinct,
    levels,
    maxCopies: levels.length,
    ownedQty: raw.ownedQty ?? 0,
    singles: raw.singles ?? 0,
    duplicatedCards: raw.duplicatedCards ?? 0,
    duplicatedCopies: raw.duplicatedCopies ?? 0,
    extraCopies: raw.extraCopies ?? 0,
    missing: Math.max(0, total - ownedDistinct),
    completion: total ? Math.round((ownedDistinct / total) * 1000) / 10 : 0,
    valueEur: round(raw.valueEur),
    duplicatedValueEur: round(raw.duplicatedValueEur),
    catalogValueEur: round(raw.catalogValueEur),
  };
}

/**
 * Recalcule les compteurs de toutes les séries en deux agrégations, quel que
 * soit leur nombre. Sert à la migration au démarrage et à une remise à plat
 * manuelle si les totaux semblent décalés.
 */
export async function recomputeAllSeriesStats() {
  const [owned, catalog, hist] = await Promise.all([
    col.items().aggregate([
      {
        $group: {
          _id: '$seriesId',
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
        },
      },
    ], { allowDiskUse: true }).toArray(),

    col.cards().aggregate([
      { $group: { _id: '$seriesId', total: { $sum: 1 }, catalogValueEur: { $sum: { $ifNull: ['$priceEur', 0] } } } },
    ], { allowDiskUse: true }).toArray(),

    // Histogramme des quantités, dont se déduisent les niveaux de chaque série.
    col.items().aggregate([
      {
        $group: {
          _id: { seriesId: '$seriesId', q: '$quantity' },
          cards: { $sum: 1 },
          value: { $sum: { $ifNull: ['$card.priceEur', 0] } },
        },
      },
    ], { allowDiskUse: true }).toArray(),
  ]);

  const byOwned = new Map(owned.map((o) => [String(o._id), o]));
  const byCatalog = new Map(catalog.map((c) => [String(c._id), c]));

  const byHistogram = new Map();
  for (const row of hist) {
    const key = String(row._id.seriesId);
    if (!byHistogram.has(key)) byHistogram.set(key, []);
    byHistogram.get(key).push({ q: row._id.q ?? 0, cards: row.cards, value: row.value ?? 0 });
  }

  const series = await col.series().find({}, { projection: { totalCards: 1 } }).toArray();
  const ops = series.map((s) => {
    const key = String(s._id);
    const cat = byCatalog.get(key);
    return {
      updateOne: {
        filter: { _id: s._id },
        update: {
          $set: {
            stats: buildStats({
              ...(byOwned.get(key) ?? {}),
              total: s.totalCards ?? cat?.total ?? 0,
              catalogValueEur: cat?.catalogValueEur ?? 0,
              histogram: byHistogram.get(key) ?? [],
            }),
            statsAt: new Date(),
          },
        },
      },
    };
  });

  for (let i = 0; i < ops.length; i += 500) {
    await col.series().bulkWrite(ops.slice(i, i + 500), { ordered: false });
  }
  invalidateStats();
  return ops.length;
}

export async function refreshSeriesStatsMany(seriesIds) {
  const unique = [...new Set(seriesIds.map((id) => String(id)))];
  for (const id of unique) await refreshSeriesStats(id);
}

/**
 * Analyse une référence saisie par l'utilisateur : « 51/103 », « 51 », « 103-51 »,
 * « DLR 51 » ou un nom de carte.
 */
export function parseCardRef(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return { kind: 'empty' };

  let m = text.match(/^(\d{1,4})\s*[/\-:]\s*([A-Za-z0-9]{1,8})$/);
  if (m) return { kind: 'ref', index: Number(m[1]), setToken: m[2] };

  m = text.match(/^([A-Za-z]{2,6})\s*[-/ ]\s*(\d{1,4})$/);
  if (m) return { kind: 'code', code: m[1].toUpperCase(), index: Number(m[2]) };

  m = text.match(/^(\d{1,4})$/);
  if (m) return { kind: 'index', index: Number(m[1]) };

  return { kind: 'name', name: text };
}
