import { oid } from '../../../core/database/objectId.js';
import { escapeRegex, normalize } from '../../../core/text.js';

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
