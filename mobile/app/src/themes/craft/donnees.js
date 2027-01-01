/** La série affichée : cartes, pages, totaux, et ce que l'écran retient. */
import { K } from './outils.js';

// Les cartes du noyau, sans copie : KB.objectifs compte dessus, un ajout y paraît aussitôt.
export const cards = K.cards;
cards.forEach(function (c) { c.seq = 0; });
export const byIndex = new Map(cards.map(function (c) { return [c.index, c]; }));
export const SERIE = K.series.find(function (s) { return s.id === K.currentSeriesId; }) || K.series[0];
export const COLS = SERIE.binder.cols, ROWS = SERIE.binder.rows;
export const TODAY = K.today;
export const FAV1 = K.favorites[0];
let seq = 0;
export function prochaineSeq() { seq += 1; return seq; }

export const state = {
  page: 1, marquer: true, noms: true,
  vue: 'toutes', tri: 'numero', sens: 'asc', fav: null, q: '',
  lot: [], derniere: null, anime: null, ajoutDirect: false
};
try { document.documentElement.dataset.main = localStorage.getItem('kibotos-craft-main') || 'droite'; } catch (e) { /* stockage indisponible */ }

export function totaux() {
  const t = { catalogue: cards.length, distinct: 0, qty: 0, singles: 0, dupCards: 0, dupCopies: 0, value: 0, catValue: 0 };
  cards.forEach(function (c) {
    t.catValue += c.price;
    if (c.qty > 0) {
      t.distinct++; t.qty += c.qty; t.value += c.price * c.qty;
      if (c.qty === 1) t.singles++; else { t.dupCards++; t.dupCopies += c.qty; }
    }
  });
  t.extra = t.qty - t.distinct;
  return t;
}

export const aTrouver = KB.objectifs.aTrouver;
export function nbPages() { return KB.classeur.pages(); }
function pageCards(p) { return KB.classeur.cartes(p); }
export function pageInfo(p) {
  const e = KB.classeur.etat(p);
  return { page: p, owned: e.garnies, slots: e.cartes.length, cards: e.cartes, status: e.statut };
}
export function prochaineManquante() {
  for (let k = 1, n = nbPages(); k <= n; k++) {
    const p = ((state.page - 1 + k) % n) + 1;
    const m = pageCards(p).filter(aTrouver)[0];
    if (m) return { page: p, carte: m };
  }
  return null;
}
