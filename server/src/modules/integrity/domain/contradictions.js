/*
 * Ce qui ne peut pas être vrai en même temps dans la base : une carte possédée
 * que le catalogue n'a plus, un compteur qui n'est pas le compte de ses cartes.
 * Chaque entrée cherche les documents fautifs ; aucun trouvé, tout va bien.
 *
 * Une règle de core/database/schemas.js ne voit qu'un document à la fois : ce
 * qui en lie deux se vérifie ici.
 */

/** Les valeurs de `field` qui ne mènent à rien dans `to`. À `null`, il n'y a rien à suivre. */
const lost = (from, field, to, label) => ({
  label,
  from,
  pipeline: [
    { $match: { [field]: { $ne: null } } },
    { $group: { _id: `$${field}` } },
    { $lookup: { from: to, localField: '_id', foreignField: '_id', pipeline: [{ $project: { _id: 1 } }], as: 'found' } },
    { $match: { found: { $size: 0 } } },
  ],
});

const LINKS = [
  lost('items', 'userId', 'users', 'Comptes disparus dont il reste des cartes'),
  lost('userSeries', 'userId', 'users', 'Comptes disparus dont il reste des classeurs'),
  lost('wallets', 'userId', 'users', 'Comptes disparus dont il reste un portefeuille'),
  lost('items', 'cardId', 'cards', 'Cartes possédées que le catalogue n\'a plus'),
  lost('items', 'seriesId', 'series', 'Séries disparues dont il reste des cartes possédées'),
  lost('userSeries', 'seriesId', 'series', 'Séries disparues dont il reste un classeur'),
  lost('cards', 'seriesId', 'series', 'Séries disparues dont il reste des cartes au catalogue'),
  lost('series', 'categoryId', 'categories', 'Catégories disparues dont il reste des séries'),
];

const FAVORITES = {
  label: 'Listes de favoris disparues où des cartes sont encore rangées',
  from: 'items',
  pipeline: [
    { $unwind: '$favoriteIds' },
    { $group: { _id: '$favoriteIds' } },
    { $lookup: { from: 'favorites', localField: '_id', foreignField: '_id', as: 'found' } },
    { $match: { found: { $size: 0 } } },
  ],
};

/** `cards.ownerId` est recopié de la série : s'il en diffère, une carte privée se voit, ou une publiée disparaît. */
const OWNERS = {
  label: 'Séries dont des cartes n\'ont pas le même propriétaire',
  from: 'cards',
  pipeline: [
    { $group: { _id: { series: '$seriesId', owner: '$ownerId' } } },
    { $lookup: { from: 'series', localField: '_id.series', foreignField: '_id', as: 'series' } },
    { $unwind: '$series' },
    { $match: { $expr: { $ne: [{ $ifNull: ['$_id.owner', null] }, { $ifNull: ['$series.ownerId', null] }] } } },
    { $project: { _id: '$_id.series' } },
  ],
};

/** Ce qu'un compte possède d'une série, compté sur ses cartes : l'index `user_series` sert chaque ligne. */
const COUNTERS = {
  label: 'Classeurs dont les compteurs ne sont pas le compte de leurs cartes',
  from: 'userSeries',
  pipeline: [
    {
      $lookup: {
        from: 'items',
        localField: 'seriesId',
        foreignField: 'seriesId',
        let: { owner: '$userId' },
        pipeline: [
          { $match: { $expr: { $eq: ['$userId', '$$owner'] } } },
          { $group: { _id: null, copies: { $sum: '$quantity' }, cards: { $sum: 1 } } },
        ],
        as: 'real',
      },
    },
    { $set: { real: { $ifNull: [{ $first: '$real' }, { copies: 0, cards: 0 }] } } },
    {
      $match: {
        $expr: {
          $or: [
            { $ne: [{ $ifNull: ['$stats.ownedQty', 0] }, '$real.copies'] },
            { $ne: [{ $ifNull: ['$stats.ownedDistinct', 0] }, '$real.cards'] },
          ],
        },
      },
    },
  ],
};

const TOTALS = {
  label: 'Séries dont le nombre de cartes annoncé n\'est pas le bon',
  from: 'series',
  pipeline: [
    { $lookup: { from: 'cards', localField: '_id', foreignField: 'seriesId', pipeline: [{ $count: 'n' }], as: 'cards' } },
    { $match: { $expr: { $ne: [{ $ifNull: ['$totalCards', 0] }, { $ifNull: [{ $first: '$cards.n' }, 0] }] } } },
  ],
};

/** Le serveur les reprend chaque minute : au bout d'une heure, quelque chose l'en empêche. */
const PENDING = {
  label: 'Opérations de diamants en suspens depuis plus d\'une heure',
  from: 'walletOps',
  pipeline: [{
    $match: { status: 'pending', $expr: { $lt: ['$at', { $dateSubtract: { startDate: '$$NOW', unit: 'hour', amount: 1 } }] } },
  }],
};

export const CONTRADICTIONS = [...LINKS, FAVORITES, OWNERS, COUNTERS, TOTALS, PENDING];
