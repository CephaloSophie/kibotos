/*
 * Sept sections, sept lettres : ΚΙΒΩΤΟΣ. Chacune a sa couleur, celle de son
 * intercalaire, de ses fiches et de la table sur laquelle le classeur est posé.
 * `texte` se lit sur `fond` : le contraste est mesuré par les tests.
 */
export const SECTIONS = [
  { cle: 'entrer', lettre: 'Κ', fond: '#c8341a', texte: '#ffffff' },
  { cle: 'classeurs', lettre: 'Ι', fond: '#0a7a5e', texte: '#ffffff' },
  { cle: 'themes', lettre: 'Β', fond: '#2355e0', texte: '#ffffff' },
  { cle: 'ecran', lettre: 'Ω', fond: '#ff8a1f', texte: '#1b0d00' },
  { cle: 'lecteur', lettre: 'Τ', fond: '#27bfe6', texte: '#04212b' },
  { cle: 'bibliotheque', lettre: 'Ο', fond: '#6b3fe0', texte: '#ffffff' },
  { cle: 'series', lettre: 'Σ', fond: '#cf2763', texte: '#ffffff' },
];
/** Fermé, le classeur est posé sur un jaune d'or. */
export const TABLE_FERMEE = { fond: '#ffc21a', texte: '#181204' };

export const couleursDe = (section) => SECTIONS[section] ?? TABLE_FERMEE;
