/**
 * Qui voit quoi.
 *
 * Une série est visible d'un collectionneur si elle est **publiée au
 * catalogue** (`ownerId: null`, `status: 'published'`) ou si c'est **sa**
 * série privée (`ownerId` = lui). Un brouillon, une série en validation ou la
 * série privée d'un autre n'existent pas pour lui : on répond 404, pas 403,
 * pour ne pas révéler leur existence.
 *
 * Les cartes portent `ownerId` et `published`, recopiés de leur série : une
 * recherche dans le catalogue reste servie par un index sans jointure.
 */
export const visibleSeriesFilter = (userId) => ({
  $or: [
    { ownerId: null, status: 'published' },
    { ownerId: userId, status: 'published' },
  ],
});

export const visibleCardsFilter = (userId) => ({
  $or: [{ ownerId: null, published: true }, { ownerId: userId }],
});

export function canSeeSeries(series, user) {
  if (!series || !user) return false;
  if (series.ownerId) return String(series.ownerId) === String(user._id);
  return series.status === 'published';
}

export function canSeeCard(card, user) {
  if (!card || !user) return false;
  if (card.ownerId) return String(card.ownerId) === String(user._id);
  return card.published === true;
}
