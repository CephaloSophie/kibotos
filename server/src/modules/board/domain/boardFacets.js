/**
 * Le balayage du tableau de bord : une seule lecture des cartes possédées du
 * périmètre, dont toutes les mesures sortent ensemble.
 *
 * Deux mesures de doublons cohabitent, volontairement distinctes :
 *
 * - `duplicatedCards` / `duplicatedCopies` — le vocabulaire des compteurs :
 *   une carte détenue 3 fois, ce sont 3 exemplaires en double ;
 * - `extraCopies` — les exemplaires **au-delà du premier** : la même carte
 *   détenue 3 fois en donne 2. C'est ce qu'on a en trop, donc ce qu'on peut
 *   échanger.
 *
 * Chaque tri se termine par un champ unique : à égalité, l'ordre reste le même
 * d'un chargement à l'autre.
 */
const price = { $ifNull: ['$card.priceEur', 0] };
const extra = { $max: [{ $subtract: ['$quantity', 1] }, 0] };
const countIf = (condition, value = 1) => ({ $sum: { $cond: [condition, value, 0] } });
const several = { $gt: ['$quantity', 1] };

export const copiesValue = { $sum: { $multiply: [price, '$quantity'] } };

const TOTALS = [{
  $group: {
    _id: null,
    cards: { $sum: 1 },
    copies: { $sum: '$quantity' },
    singles: countIf({ $eq: ['$quantity', 1] }),
    duplicatedCards: countIf(several),
    duplicatedCopies: countIf(several, '$quantity'),
    extraCopies: { $sum: extra },
    maxCopies: { $max: '$quantity' },
    valueEur: copiesValue,
    unitValueEur: { $sum: price },
    extraValueEur: { $sum: { $multiply: [price, extra] } },
  },
}];

const QUANTITIES = [
  { $group: { _id: '$quantity', cards: { $sum: 1 }, copies: { $sum: '$quantity' } } },
  { $sort: { _id: 1 } },
];

const RARITIES = [
  {
    $group: {
      _id: { $ifNull: ['$card.rarity', 'Sans rareté'] },
      cards: { $sum: 1 },
      copies: { $sum: '$quantity' },
      valueEur: copiesValue,
    },
  },
  { $sort: { cards: -1, _id: 1 } },
  { $limit: 14 },
];

const TIMELINE = [
  { $project: { copies: 1 } },
  { $unwind: '$copies' },
  { $match: { 'copies.acquiredAt': { $ne: null } } },
  {
    $group: {
      _id: { $dateToString: { format: '%Y-%m', date: '$copies.acquiredAt' } },
      copies: { $sum: 1 },
    },
  },
  { $sort: { _id: 1 } },
  { $limit: 36 },
];

const TAGS = [
  { $unwind: '$tags' },
  { $group: { _id: '$tags', cards: { $sum: 1 }, copies: { $sum: '$quantity' } } },
  { $sort: { cards: -1, _id: 1 } },
  { $limit: 12 },
];

export const boardFacets = (match) => [
  { $match: match },
  {
    $facet: {
      totals: TOTALS,
      quantities: QUANTITIES,
      rarities: RARITIES,
      valuable: [{ $sort: { 'card.priceEur': -1, _id: 1 } }, { $limit: 5 }],
      duplicated: [{ $sort: { quantity: -1, 'card.priceEur': -1, _id: 1 } }, { $limit: 5 }],
      latest: [{ $match: { lastAcquiredAt: { $ne: null } } }, { $sort: { lastAcquiredAt: -1, _id: -1 } }, { $limit: 5 }],
      timeline: TIMELINE,
      tags: TAGS,
    },
  },
];
