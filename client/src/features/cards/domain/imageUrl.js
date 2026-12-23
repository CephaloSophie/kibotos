/** Chemin d'affichage d'un visuel (local, sinon CDN d'origine). */
export const imageUrl = (card) => {
  if (!card) return null;
  if (card.image) return `/${String(card.image).replace(/^\/+/, '')}`;
  return card.remoteImage ?? null;
};
