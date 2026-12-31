import { CARTES, COLONNES, PAGES, PAR_PAGE } from './cartes.js';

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
const FONDU = [0.55, 0.38, 0.28, 0.22, 0.18];
const FLOU = [0.5, 1.4, 2.2, 2.8, 3.4];

export function styleFantome(f) {
  const pas = Math.min(f.profondeur, FONDU.length) - 1;
  return { '--fondu': FONDU[pas], '--flou': `${FLOU[pas]}px` };
}
