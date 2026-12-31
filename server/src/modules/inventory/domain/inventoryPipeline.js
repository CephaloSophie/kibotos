const price = { $ifNull: ['$card.priceEur', 0] };

/** Ce que chaque portée retient, et la quantité qu'elle fait compter. */
const SCOPES = {
  all: { counted: '$quantity' },
  binder: { match: { binderQty: { $gt: 0 } }, counted: '$binderQty' },
  extras: { match: { extraQty: { $gt: 0 } }, counted: '$extraQty' },
  singles: { match: { quantity: 1 }, counted: '$quantity' },
  duplicated: { match: { quantity: { $gt: 1 } }, counted: '$quantity' },
};

const SORTS = {
  extras: { extraQty: -1, 'card.index': 1 },
  quantity: { quantity: -1, 'card.index': 1 },
  price: { 'card.priceEur': -1, 'card.index': 1 },
  name: { 'card.searchName': 1 },
  series: { setNumber: 1, 'card.index': 1 },
};

export const parseScope = (raw) => (Object.hasOwn(SCOPES, raw ?? '') ? raw : 'all');

/**
 * Les cartes d'une portée, une page à la fois, avec leurs totaux.
 *
 * Pour une série faite `runs` fois : `binderQty` garnit les classeurs,
 * `extraQty` est ce qui dépasse. À égalité de tri, `_id` départage : une carte
 * ne saute pas d'une page à l'autre.
 */
export function inventoryPipeline(match, { userId, scope, sort, page }) {
  const { match: scopeMatch, counted } = SCOPES[scope];
  return [
    { $match: match },
    {
      $lookup: {
        from: 'userSeries',
        localField: 'seriesId',
        foreignField: 'seriesId',
        as: 'serie',
        pipeline: [{ $match: { userId } }, { $project: { runs: 1, name: 1, tracked: 1, custom: 1 } }],
      },
    },
    { $addFields: { serie: { $first: '$serie' } } },
    { $addFields: { runs: { $max: [1, { $ifNull: ['$serie.runs', 1] }] } } },
    {
      $addFields: {
        binderQty: { $min: ['$quantity', '$runs'] },
        extraQty: { $max: [0, { $subtract: ['$quantity', '$runs'] }] },
      },
    },
    ...(scopeMatch ? [{ $match: scopeMatch }] : []),
    {
      $facet: {
        data: [{ $sort: { ...(SORTS[sort] ?? SORTS.series), _id: 1 } }, { $skip: page.skip }, { $limit: page.limit }],
        total: [{ $count: 'n' }],
        sums: [{
          $group: {
            _id: null,
            copies: { $sum: '$quantity' },
            binder: { $sum: '$binderQty' },
            extras: { $sum: '$extraQty' },
            value: { $sum: { $multiply: [price, '$quantity'] } },
            scopeValue: { $sum: { $multiply: [price, counted] } },
          },
        }],
      },
    },
  ];
}
