/** Les heures du cadran : les destinations du menu. */
/* Les heures du cadran : une destination chacune.
   Doublons et favoris sont des filtres de « Mes cartes » ; échanges et historique
   vivent sur la fiche et dans « Mes cartes ». Le cadran se partage entre ce qui reste. */
export const HEURES = [
  { id: 'accueil', court: 'Accueil', nom: 'Accueil', desc: 'Le tableau de bord : la course du soleil sur la collection.', ic: 'foyer', href: '#/accueil' },
  { id: 'series', court: 'Séries', nom: 'Mes séries', desc: 'Le champ de stèles : un classeur par série.', ic: 'steles', href: '#/series' },
  { id: 'classeurs', court: 'Classeurs', nom: 'Mes classeurs', desc: 'Une stèle par classeur : une série faite deux fois en dresse deux.', ic: 'tablette', href: '#/classeurs' },
  { id: 'cartes', court: 'Cartes', nom: 'Mes cartes', desc: 'La grille, la recherche et les strates de filtres.', ic: 'cartes', href: '#/cartes' },
  { id: 'verifier', court: 'Vérifier', nom: 'Vérifier une carte', desc: 'La caméra dit si vous l’avez, et combien de fois.', ic: 'verifier', kb: 'verifier' },
  { id: 'carnet', court: 'Échanges', nom: 'Carnet d’échange', desc: 'Ce que vous cherchez, ce que vous échangez.', ic: 'echanges', kb: 'carnet' },
  { id: 'catalogue', court: 'Catalogue', nom: 'Catalogue des séries', desc: 'Toutes les séries qui existent : en suivre une autre.', ic: 'carriere', kb: 'catalogue' },
  { id: 'reglages', court: 'Réglages', nom: 'Réglages', desc: 'Le thème, la série affichée, le compte.', ic: 'rose', kb: 'reglages' }
];

export const N_H = HEURES.length, PAS = 360 / N_H;
