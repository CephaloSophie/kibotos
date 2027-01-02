/*
 * Ce que Camille possède. Chaque page de neuf pochettes est choisie : des pages
 * complètes qui se suivent, puis des pages à trous dont les plus belles cartes
 * sont là. `manque` : page → pochettes vides (1 à 9).
 */
export const PAR_PAGE = 9;

export const POSSESSION = {
  delta: {
    manque: {
      4: [4, 9], 7: [3, 5], 8: [1, 8], 9: [1, 5, 8], 12: [2, 4], 15: [1, 6, 7, 8], 16: [4],
    },
    doubles: { 3: 2, 20: 2, 32: 3, 47: 2, 58: 2, 69: 4, 74: 2, 88: 2, 105: 2, 114: 2 },
  },
  30: {
    manque: {
      3: [4, 8], 6: [1, 6], 7: [2, 7], 9: [1, 5, 9], 11: [3, 5, 7], 14: [2, 6, 8], 17: [2, 8], 18: [1, 3],
    },
    doubles: { 1: 2, 12: 3, 21: 2, 28: 2, 29: 3, 31: 2, 40: 2, 64: 2, 73: 2, 90: 2, 109: 2, 128: 2 },
  },
};

/** Les autres classeurs de l'étagère : séries au nom inventé, faites de cartes des deux vraies. */
export const AUTRES = [
  { nom: 'Aube dorée', code: 'AUB', de: ['30', 127, 158], theme: 'or', part: 1, lieu: 'Étagère du salon' },
  { nom: 'Nuit étoilée', code: 'NUI', de: ['delta', 54, 95], theme: 'nuit', part: 0.82, lieu: 'Étagère du salon' },
  { nom: 'Forêt profonde', code: 'FOR', de: ['delta', 0, 24], theme: 'foret', part: 1, lieu: 'Étagère du salon' },
  { nom: 'Marée haute', code: 'MAR', de: ['30', 15, 45], theme: 'lagon', part: 0.7, lieu: 'Étagère du salon' },
  { nom: 'Braises', code: 'BRA', de: ['delta', 17, 51], theme: 'cuivre', part: 0.62, lieu: 'Bureau' },
  { nom: 'Coffret holographique', code: 'HOL', de: ['delta', 108, 141], theme: 'holo', part: 0.9, lieu: 'Bureau' },
  { nom: 'Premiers pas', code: 'PAS', de: ['30', 27, 63], theme: 'soleil', part: 1, lieu: 'Bureau' },
  { nom: 'Minuit pile', code: 'MIN', de: ['30', 63, 100], theme: 'amethyste', part: 0.58, lieu: 'Bureau' },
  { nom: 'Carnet de voyage', code: 'VOY', de: ['delta', 75, 110], theme: 'cuir', part: 0.76, lieu: 'Étagère du salon' },
  { nom: 'Ateliers réunis', code: 'ATE', de: ['delta', 27, 63], theme: 'kraft', part: 0.35, lieu: 'Étagère du salon' },
];

/** La quantité de la carte n (1, 2, 3…) d'une des deux vraies séries. */
export function quantiteDe(cle, n) {
  const { manque, doubles } = POSSESSION[cle];
  const page = Math.ceil(n / PAR_PAGE);
  const pochette = n - (page - 1) * PAR_PAGE;
  if (manque[page]?.includes(pochette)) return 0;
  return doubles[n] ?? 1;
}
