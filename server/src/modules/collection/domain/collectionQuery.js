import { oid } from '../../../core/database/objectId.js';
import { escapeRegex, normalize } from '../../../core/text.js';
import { FILTERS, SORTS } from './ownershipQuery.js';

/* ------------------------------------------------------------------------
 * Vue globale de la collection.
 *
 * Elle interroge directement `items`, dont chaque document embarque un
 * instantané de la carte. Les filtres et le tri portent donc sur des champs
 * réels et indexés : la requête reste servie par un index même avec des
 * centaines de milliers de lignes, au lieu de parcourir la collection.
 * ---------------------------------------------------------------------- */

const listOf = (value) => String(value).split(',').map((part) => part.trim()).filter(Boolean);
const bound = (value) => (value === undefined || value === '' ? NaN : Number(value));

/** « Au moins N exemplaires » (2, 3, 4…) prime sur « doublons », dont il est une version plus précise. */
function quantityCondition(filter, minCopies) {
  const least = Number.parseInt(minCopies, 10);
  if (Number.isFinite(least) && least > 1) return { $gte: Math.min(999, least) };
  return filter === 'duplicates' ? { $gt: 1 } : null;
}

function priceCondition({ priceMin, priceMax }) {
  const [min, max] = [bound(priceMin), bound(priceMax)];
  const range = { ...(Number.isFinite(min) ? { $gte: min } : {}), ...(Number.isFinite(max) ? { $lte: max } : {}) };
  return Object.keys(range).length ? range : null;
}

function acquiredCondition({ acquiredFrom, acquiredTo }) {
  if (!acquiredFrom && !acquiredTo) return null;
  return {
    ...(acquiredFrom ? { $gte: new Date(acquiredFrom) } : {}),
    ...(acquiredTo ? { $lte: new Date(`${acquiredTo}T23:59:59.999Z`) } : {}),
  };
}

/**
 * Le nom, le numéro ou l'illustrateur. Ancrée au début, la recherche est servie
 * par l'index { 'card.searchName', _id } ; l'appelant repasse en recherche
 * « contient » si le préfixe ne donne rien.
 */
function searchCondition(q, contains) {
  const anchor = contains ? '' : '^';
  const starting = (text) => new RegExp(anchor + escapeRegex(text), 'i');
  return {
    $or: [
      { 'card.searchName': starting(normalize(q)) },
      { 'card.number': starting(String(q)) },
      { 'card.illustrator': starting(String(q)) },
    ],
  };
}

/**
 * Construit le filtre Mongo d'une requête sur `items`.
 *
 * `scope` est le périmètre de la requête : le collectionneur (toujours) et la
 * catégorie active (si elle est choisie). Ils viennent en tête du filtre, comme
 * en tête de chaque index de `items`.
 */
export function collectionMatch(query, { contains = false, scope } = {}) {
  if (!scope?.userId) throw new Error('collectionMatch : collectionneur manquant');
  const filter = FILTERS.includes(query.filter) ? query.filter : 'owned';
  const rarities = query.rarity ? listOf(query.rarity) : [];

  const conditions = {
    userId: scope.userId,
    categoryId: scope.categoryId,
    seriesId: query.seriesId && oid(query.seriesId, 'série'),
    setNumber: query.setNumber && String(query.setNumber),
    quantity: quantityCondition(filter, query.minCopies),
    'favoriteIds.0': filter === 'favorites' && { $exists: true },
    'tags.0': filter === 'tagged' && { $exists: true },
    favoriteIds: query.favorite && oid(query.favorite, 'favori'),
    tags: query.tag && String(query.tag),
    'card.rarity': rarities.length > 0 && { $in: rarities },
    'card.versions': query.version && String(query.version),
    'card.priceEur': priceCondition(query),
    lastAcquiredAt: acquiredCondition(query),
    $and: query.q && [searchCondition(query.q, contains)],
  };
  return { match: Object.fromEntries(Object.entries(conditions).filter(([, condition]) => condition)), filter };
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
