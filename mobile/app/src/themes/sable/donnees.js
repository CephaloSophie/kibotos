/** La série affichée : cartes, pages, totaux, et ce que l'écran retient. */
import { K } from './outils.js';

export const cartes = K.cards;
export const parIndex = new Map(cartes.map(function (c) { return [c.index, c]; }));
export const SERIE = K.series.find(function (s) { return s.id === K.currentSeriesId; }) || K.series[0];
export const FAV1 = K.favorites[0] || null;
export const BUT = KB.objectifs;

export function bilan() {
  const b = { catalogue: cartes.length, distinct: 0, qty: 0, singles: 0, dupCards: 0, dupCopies: 0, valeur: 0 };
  cartes.forEach(function (c) {
    if (c.qty > 0) {
      b.distinct++; b.qty += c.qty; b.valeur += c.qty * c.price;
      if (c.qty === 1) b.singles++; else { b.dupCards++; b.dupCopies += c.qty; }
    }
  });
  b.extra = b.qty - b.distinct;
  b.valeur = Math.round(b.valeur * 100) / 100;
  return b;
}
// Le classeur ne tient que les cartes de l'objectif poursuivi, rangées comme sur l'étagère (KB.classeur).
export function nbPages() { return KB.classeur.pages(); }
export function cartesDePage(p) { return KB.classeur.cartes(p); }
// Garnie ne veut pas dire complète : il peut rester une reverse à trouver.
export function statutPage(p) {
  const e = KB.classeur.etat(p);
  return { page: p, owned: e.garnies, slots: e.cartes.length, statut: e.statut };
}
export function compteFavori(id) { return cartes.filter(function (c) { return c.favorites.indexOf(id) >= 0; }).length; }

export const etat = {
  vue: null, page: 1, marquer: true, revers: false,
  f: { voir: 'toutes', tri: 'numero', sens: 1, liste: '', q: '' },
  lot: [], lotValide: null, retour: '#/accueil'
};
