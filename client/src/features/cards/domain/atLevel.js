/**
 * Exemplaires encore disponibles à partir d'un niveau : au niveau 2, une carte
 * détenue 3 fois en garnit l'emplacement et en laisse 2 pour la suite.
 */
export const atLevel = (quantity = 0, level = 1) =>
  (level > 1 ? Math.max(0, quantity - (level - 1)) : quantity);
