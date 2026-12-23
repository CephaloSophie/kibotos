/** Carte prête à l'affichage, depuis une ligne de collection. */
export const ownedCard = (item) => (item ? {
  _id: item.cardId,
  itemId: item._id,
  seriesId: item.seriesId,
  setNumber: item.setNumber,
  quantity: item.quantity,
  owned: true,
  firstAcquiredAt: item.firstAcquiredAt ?? null,
  lastAcquiredAt: item.lastAcquiredAt ?? null,
  tags: item.tags ?? [],
  ...item.card,
} : null);
