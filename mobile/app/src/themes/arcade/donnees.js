/** La série affichée : cartes, pages, totaux, et l'état de la partie. */
import { K } from './outils.js';

export const SERIE = K.series.find(function (s) { return s.id === K.currentSeriesId; }) || K.series[0];
export const CARDS = K.cards;
export const BY = new Map(CARDS.map(function (c) { return [c.index, c]; }));
export const FAVS = K.favorites;
export const ROWS = SERIE.binder.rows, COLS = SERIE.binder.cols;
export const TODAY = K.today;
export const OBJ = KB.objectifs;      // toute la série, set principal, master set… : ce que le classeur montre
export const RAYONS = { series: 'Mes séries', classeurs: 'Mes classeurs' };

export const state = {
  credits: 0,
  mark: true,               // « Marquer les pages complètes »
  filters: { vue: 'toutes', tri: 'numero', dir: 'asc', fav: '', q: '' },
  lot: [],                  // [{ index, n }] — la dernière saisie en tête
  menuSel: null,
  cherche: false,           // la recherche du rayon est dépliée
};

export function totals() {
  const t = { distinct: 0, qty: 0, singles: 0, dupCards: 0, dupCopies: 0, value: 0 };
  CARDS.forEach(function (c) {
    if (c.qty <= 0) return;
    t.distinct++; t.qty += c.qty; t.value += c.price * c.qty;
    if (c.qty > 1) { t.dupCards++; t.dupCopies += c.qty; } else t.singles++;
  });
  t.extra = t.qty - t.distinct;
  return t;
}

export function pages() { return KB.classeur.pages(); }
export function pageCards(n) { return KB.classeur.cartes(n); }
/** `owned` compte les pochettes garnies ; une page n'est complète que si plus rien n'y est à trouver, tirages compris. */
export function pageInfo(n) {
  const e = KB.classeur.etat(n);
  return { page: n, owned: e.garnies, slots: e.cartes.length, reste: e.reste, status: { complete: 'complete', partielle: 'partial', vide: 'empty' }[e.statut] };
}
export function pageStats() {
  const s = { complete: 0, partial: 0, empty: 0 };
  for (let p = 1; p <= pages(); p++) s[pageInfo(p).status]++;
  return s;
}
export function nextMissing(from, dir) {
  dir = dir || 1;
  const total = pages();
  for (let i = 1; i <= total; i++) {
    const p = ((from - 1 + dir * i) % total + total) % total + 1;
    if (pageInfo(p).status !== 'complete') return p;
  }
  return null;
}
