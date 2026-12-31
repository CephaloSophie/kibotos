/** Les cartes d'un objectif, comme filtre Mongo sur `cards` ; rien si on regarde toute la série. */
export const goalCardsMatch = (key) => (key ? { 'goals.k': key } : {});

/**
 * Tirages qu'un collectionneur détient d'une carte, comme expression Mongo :
 * la règle de `printingOf` (collection/domain/printings.js), sans doublon.
 */
export const heldVersions = (copies, cardVersions) => ({
  $setUnion: [{
    $map: {
      input: { $ifNull: [copies, []] },
      as: 'c',
      in: { $ifNull: ['$$c.version', { $ifNull: [{ $first: { $ifNull: [cardVersions, []] } }, ''] }] },
    },
  }, []],
});

/** Les tirages que l'objectif `key` demande de la carte ; vide si elle compte une seule fois. */
const askedVersions = (key) => ({
  $ifNull: [{
    $first: {
      $map: { input: { $filter: { input: '$goals', as: 'g', cond: { $eq: ['$$g.k', key] } } }, as: 'g', in: '$$g.v' },
    },
  }, []],
});

/**
 * Étapes d'agrégation d'une carte face à un objectif, après `ownershipFields`
 * et `levelFields` : `goalNeed` (tirages demandés), `goalHave` (détenus) et
 * `goalMissing` (la liste de ceux qui manquent, vide si la carte ne compte
 * qu'une fois).
 */
export function goalStages(key, level = 1) {
  if (!key) return [];
  // Au-delà du premier classeur, un tirage n'est rangé nulle part : la carte compte une fois.
  const several = { $and: [{ $gt: [{ $size: '$goalVersions' }, 1] }, level === 1] };
  const absent = { $filter: { input: '$goalVersions', as: 'v', cond: { $not: [{ $in: ['$$v', '$goalHeld'] }] } } };
  const once = { $cond: [{ $gt: ['$levelQty', 0] }, 1, 0] };
  return [
    { $addFields: { goalVersions: askedVersions(key), goalHeld: heldVersions('$copies', '$versions') } },
    {
      $addFields: {
        goalNeed: { $cond: [several, { $size: '$goalVersions' }, 1] },
        goalMissing: { $cond: [several, absent, []] },
      },
    },
    { $addFields: { goalHave: { $cond: [several, { $subtract: ['$goalNeed', { $size: '$goalMissing' }] }, once] } } },
  ];
}
