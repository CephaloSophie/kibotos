import { COULEURS, QUANTITES } from './regne-delta.js';

/*
 * Le classeur de démonstration : 141 cartes en 3 × 3, chacune réduite à une
 * grille de 3 × 4 couleurs. Agrandie par le navigateur, cette grille donne un
 * flou de couleurs : on devine une carte, jamais son image.
 */
export const COLONNES = 3;
export const RANGEES = 3;
export const PAR_PAGE = COLONNES * RANGEES;

export const CARTES = Array.from({ length: QUANTITES.length }, (_, i) => ({
  index: i + 1,
  qty: QUANTITES.charCodeAt(i) - 48,
  couleurs: COULEURS.slice(i * 72, i * 72 + 72),
}));

export const PAGES = Math.ceil(CARTES.length / PAR_PAGE);

export function cartesDeLaPage(page) {
  const debut = (page - 1) * PAR_PAGE;
  return Array.from({ length: PAR_PAGE }, (_, k) => CARTES[debut + k] ?? null);
}

/** Combien de cartes détenues au moins n fois : la progression du classeur n. */
export function detenuesAuMoins(n) {
  return CARTES.filter((c) => c.qty >= n).length;
}

/** Répartition par nombre d'exemplaires, groupée comme dans l'application au-delà de 4. */
export function repartition() {
  const groupes = [
    { cle: '1', min: 1, max: 1 },
    { cle: '2', min: 2, max: 2 },
    { cle: '3', min: 3, max: 3 },
    { cle: '4', min: 4, max: 4 },
    { cle: '5–9', min: 5, max: 9 },
    { cle: '10+', min: 10, max: Infinity },
  ];
  return groupes.map((g) => ({ ...g, n: CARTES.filter((c) => c.qty >= g.min && c.qty <= g.max).length }));
}
