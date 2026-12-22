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

const images = new Map();

/** La carte n, floutée : une image de 3 × 4 pixels, que le navigateur lisse en l'agrandissant. */
export function imageFloue(carte) {
  if (images.has(carte.index)) return images.get(carte.index);
  const toile = document.createElement('canvas');
  toile.width = 3;
  toile.height = 4;
  const ctx = toile.getContext('2d');
  const pixels = ctx.createImageData(3, 4);
  for (let k = 0; k < 12; k += 1) {
    const hex = carte.couleurs.slice(k * 6, k * 6 + 6);
    pixels.data[k * 4] = parseInt(hex.slice(0, 2), 16);
    pixels.data[k * 4 + 1] = parseInt(hex.slice(2, 4), 16);
    pixels.data[k * 4 + 2] = parseInt(hex.slice(4, 6), 16);
    pixels.data[k * 4 + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  const url = `url(${toile.toDataURL()})`;
  images.set(carte.index, url);
  return url;
}

/**
 * Ce qu'une pochette vide laisse voir, selon la règle du classeur
 * (seeThroughPosition, section 9 de CLAUDE.md) : page impaire, on regarde vers
 * les suivantes, page paire vers les précédentes ; à chaque feuille traversée
 * les colonnes s'inversent une fois sur deux, et la face change.
 */
export function fantome(index, niveau = 1) {
  const pos = index - 1;
  const page = Math.floor(pos / PAR_PAGE) + 1;
  const place = pos % PAR_PAGE;
  const rangee = Math.floor(place / COLONNES);
  const colonne = place % COLONNES;
  const sens = page % 2 === 1 ? 1 : -1;
  for (let profondeur = 1; profondeur <= PAGES; profondeur += 1) {
    const cible = page + sens * profondeur;
    if (cible < 1 || cible > PAGES) break;
    const miroir = profondeur % 2 === 1 ? COLONNES - 1 - colonne : colonne;
    const p = (cible - 1) * PAR_PAGE + rangee * COLONNES + miroir;
    const carte = CARTES[p];
    if (carte && carte.qty >= niveau) {
      return { carte, profondeur, face: profondeur % 2 === 1 ? 'dos' : 'recto' };
    }
  }
  return null;
}

/** Effacement et flou selon les feuilles traversées : les valeurs du noyau mobile, à l'échelle d'une miniature. */
export const FONDU = [0.55, 0.38, 0.28, 0.22, 0.18];
export const FLOU = [0.5, 1.4, 2.2, 2.8, 3.4];

export function styleFantome(f) {
  const pas = Math.min(f.profondeur, FONDU.length) - 1;
  return { '--fondu': FONDU[pas], '--flou': `${FLOU[pas]}px` };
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
