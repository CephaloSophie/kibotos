import { escapeRegex, normalize, oid } from './lib.js';

export const FILTERS = ['all', 'owned', 'missing', 'duplicates', 'favorites', 'tagged'];
export const SORTS = ['index', 'price', 'name', 'acquired', 'quantity', 'rarity', 'series'];

/**
 * Étape qui calcule, pour un niveau donné, le nombre d'exemplaires encore
 * disponibles à partir de ce niveau.
 *
 * Au niveau N, une carte garnit l'emplacement si elle est détenue au moins N
 * fois : `levelQty = quantity - (N - 1)`, borné à 0. Elle est en double *pour
 * ce niveau* si `levelQty > 1`, c'est-à-dire s'il reste de quoi garnir le
 * niveau suivant.
 */
export const levelFields = (level = 1) => ({
  levelQty: level > 1
    ? { $max: [0, { $subtract: ['$quantity', level - 1] }] }
    : '$quantity',
});

/**
 * Étapes $match applicables après avoir calculé `quantity`, `levelQty`,
 * `tags`, `favoriteIds` et `lastAcquiredAt` sur chaque carte.
 *
 * `level` fait porter les filtres de possession sur le niveau demandé :
 * au niveau 2, « possédées » désigne les cartes détenues au moins 2 fois.
 *
 * `goal` (après `goalStages`) : une carte manque aussi quand on l'a sans tous
 * les tirages que l'objectif demande — la reverse d'un master set.
 */
export function ownershipFilters(query, { level = 1, goal = null } = {}) {
  const stages = [];
  const filter = FILTERS.includes(query.filter) ? query.filter : 'all';
  const qty = level > 1 ? 'levelQty' : 'quantity';

  if (filter === 'owned') stages.push({ $match: { [qty]: { $gt: 0 } } });
  if (filter === 'missing') {
    stages.push({ $match: goal ? { $expr: { $lt: ['$goalHave', '$goalNeed'] } } : { [qty]: { $lte: 0 } } });
  }
  if (filter === 'duplicates') stages.push({ $match: { [qty]: { $gt: 1 } } });
  if (filter === 'favorites') stages.push({ $match: { 'favoriteIds.0': { $exists: true } } });
  if (filter === 'tagged') stages.push({ $match: { 'tags.0': { $exists: true } } });

  if (query.favorite) stages.push({ $match: { favoriteIds: oid(query.favorite, 'favori') } });
  if (query.tag) stages.push({ $match: { tags: String(query.tag) } });
  if (query.rarity) {
    const list = String(query.rarity).split(',').map((s) => s.trim()).filter(Boolean);
    if (list.length) stages.push({ $match: { rarity: { $in: list } } });
  }
  if (query.version) stages.push({ $match: { versions: String(query.version) } });

  const min = query.priceMin !== undefined && query.priceMin !== '' ? Number(query.priceMin) : null;
  const max = query.priceMax !== undefined && query.priceMax !== '' ? Number(query.priceMax) : null;
  const price = {};
  if (Number.isFinite(min)) price.$gte = min;
  if (Number.isFinite(max)) price.$lte = max;
  if (Object.keys(price).length) stages.push({ $match: { priceEur: price } });

  if (query.q) {
    const rx = new RegExp(escapeRegex(normalize(query.q)), 'i');
    stages.push({
      $match: {
        $or: [
          { searchName: rx },
          { number: new RegExp(escapeRegex(String(query.q)), 'i') },
          { illustratorSearch: rx },
        ],
      },
    });
  }

  if (query.acquiredFrom || query.acquiredTo) {
    const range = {};
    if (query.acquiredFrom) range.$gte = new Date(query.acquiredFrom);
    if (query.acquiredTo) range.$lte = new Date(`${query.acquiredTo}T23:59:59.999Z`);
    stages.push({ $match: { lastAcquiredAt: range } });
  }

  return { stages, filter };
}

export function sortStage(query, { defaultKey = 'index' } = {}) {
  const key = SORTS.includes(query.sort) ? query.sort : defaultKey;
  const dir = query.dir === 'desc' ? -1 : query.dir === 'asc' ? 1 : null;

  switch (key) {
    case 'price':
      return { sort: { priceEur: dir ?? -1, index: 1 }, key, dir: dir ?? -1 };
    case 'name':
      return { sort: { searchName: dir ?? 1, index: 1 }, key, dir: dir ?? 1 };
    case 'acquired':
      return { sort: { lastAcquiredAt: dir ?? -1, index: 1 }, key, dir: dir ?? -1 };
    case 'quantity':
      return { sort: { quantity: dir ?? -1, index: 1 }, key, dir: dir ?? -1 };
    case 'rarity':
      return { sort: { rarity: dir ?? 1, index: 1 }, key, dir: dir ?? 1 };
    case 'series':
      return { sort: { setNumber: dir ?? 1, index: dir ?? 1 }, key, dir: dir ?? 1 };
    default:
      return { sort: { index: dir ?? 1 }, key: 'index', dir: dir ?? 1 };
  }
}

/** Champs d'état de possession ajoutés à un document carte. */
export const ownershipFields = {
  quantity: { $ifNull: ['$item.quantity', 0] },
  owned: { $gt: [{ $ifNull: ['$item.quantity', 0] }, 0] },
  tags: { $ifNull: ['$item.tags', []] },
  favoriteIds: { $ifNull: ['$item.favoriteIds', []] },
  copies: { $ifNull: ['$item.copies', []] },
  firstAcquiredAt: '$item.firstAcquiredAt',
  lastAcquiredAt: '$item.lastAcquiredAt',
  itemNote: '$item.note',
  itemId: '$item._id',
  illustratorSearch: { $toLower: { $ifNull: ['$illustrator', ''] } },
};

/* ------------------------------------------------------------------------
 * Vue globale de la collection.
 *
 * Elle interroge directement `items`, dont chaque document embarque un
 * instantané de la carte. Les filtres et le tri portent donc sur des champs
 * réels et indexés : la requête reste servie par un index même avec des
 * centaines de milliers de lignes, au lieu de parcourir la collection.
 * ---------------------------------------------------------------------- */

/**
 * Construit le filtre Mongo d'une requête sur `items`.
 *
 * `scope` est le périmètre de la requête : le collectionneur (toujours) et la
 * catégorie active (si elle est choisie). Ils viennent en tête du filtre, comme
 * en tête de chaque index de `items`.
 */
export function collectionMatch(query, { contains = false, scope } = {}) {
  if (!scope?.userId) throw new Error('collectionMatch : collectionneur manquant');
  const match = { userId: scope.userId };
  if (scope.categoryId) match.categoryId = scope.categoryId;
  const and = [];

  if (query.seriesId) match.seriesId = oid(query.seriesId, 'série');
  if (query.setNumber) match.setNumber = String(query.setNumber);

  const filter = FILTERS.includes(query.filter) ? query.filter : 'owned';
  if (filter === 'duplicates') match.quantity = { $gt: 1 };

  // Niveau de duplication : « au moins N exemplaires ». Il prime sur le filtre
  // « doublons », dont il est une version plus précise (2, 3, 4…).
  const minCopies = Number.parseInt(query.minCopies, 10);
  if (Number.isFinite(minCopies) && minCopies > 1) {
    match.quantity = { $gte: Math.min(999, minCopies) };
  }
  if (filter === 'favorites') match['favoriteIds.0'] = { $exists: true };
  if (filter === 'tagged') match['tags.0'] = { $exists: true };

  if (query.favorite) match.favoriteIds = oid(query.favorite, 'favori');
  if (query.tag) match.tags = String(query.tag);

  if (query.rarity) {
    const list = String(query.rarity).split(',').map((s) => s.trim()).filter(Boolean);
    if (list.length) match['card.rarity'] = { $in: list };
  }
  if (query.version) match['card.versions'] = String(query.version);

  const min = query.priceMin !== undefined && query.priceMin !== '' ? Number(query.priceMin) : null;
  const max = query.priceMax !== undefined && query.priceMax !== '' ? Number(query.priceMax) : null;
  const price = {};
  if (Number.isFinite(min)) price.$gte = min;
  if (Number.isFinite(max)) price.$lte = max;
  if (Object.keys(price).length) match['card.priceEur'] = price;

  if (query.q) {
    const term = escapeRegex(normalize(query.q));
    const raw = escapeRegex(String(query.q));
    // Ancrée au début, la regex est servie par l'index { 'card.searchName', _id } ;
    // l'appelant repasse en recherche « contient » si le préfixe ne donne rien.
    const anchor = contains ? '' : '^';
    and.push({
      $or: [
        { 'card.searchName': new RegExp(anchor + term, 'i') },
        { 'card.number': new RegExp(anchor + raw, 'i') },
        { 'card.illustrator': new RegExp(anchor + raw, 'i') },
      ],
    });
  }

  if (query.acquiredFrom || query.acquiredTo) {
    const range = {};
    if (query.acquiredFrom) range.$gte = new Date(query.acquiredFrom);
    if (query.acquiredTo) range.$lte = new Date(`${query.acquiredTo}T23:59:59.999Z`);
    match.lastAcquiredAt = range;
  }

  if (and.length) match.$and = and;
  return { match, filter };
}

/**
 * Tri de la vue globale. Le `_id` suit toujours la même direction que le
 * champ principal : l'index composé (champ, _id) couvre alors le tri entier,
 * et la pagination reste stable entre deux pages.
 */
export function collectionSort(query) {
  const key = SORTS.includes(query.sort) ? query.sort : 'acquired';
  const asc = query.dir === 'asc' ? 1 : query.dir === 'desc' ? -1 : null;

  const build = (field, fallbackDir) => {
    const dir = asc ?? fallbackDir;
    return { sort: { [field]: dir, _id: dir }, key, dir };
  };

  switch (key) {
    case 'price': return build('card.priceEur', -1);
    case 'name': return build('card.searchName', 1);
    case 'quantity': return build('quantity', -1);
    case 'rarity': return build('card.rarity', 1);
    case 'index': return build('card.index', 1);
    case 'series': {
      const dir = asc ?? 1;
      return { sort: { setNumber: dir, 'card.index': dir, _id: dir }, key, dir };
    }
    default: return build('lastAcquiredAt', -1);
  }
}
