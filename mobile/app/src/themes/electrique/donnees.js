/** La série affichée : cartes, pages, totaux, et ce que l'écran retient. */
import { K } from './outils.js';

/* données.
   Les cartes du noyau, pas une copie : KB.objectifs compte dessus, un ajout doit s'y voir aussitôt. */
export const cards = K.cards;
cards.forEach((c) => { c.seq = 0; });
export const byIdx = new Map(cards.map((c) => [c.index, c]));
export const S = K.series.find((s) => s.id === K.currentSeriesId) || K.series[0];
export const THEMES = {};
K.binderThemes.forEach((t) => { THEMES[t.key] = t; });
export const ROWS = S.binder.rows, COLS = S.binder.cols;
export const FAVS = K.favorites;
export const FAV_MAIN = FAVS[0];
export const src = (c) => K.imageBase + c.image;

export const store = {
  get(k, d) { try { const v = localStorage.getItem('kibotos-electrique-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('kibotos-electrique-' + k, JSON.stringify(v)); } catch (e) { /* stockage refusé : tant pis */ } },
};

export const DEFAULT_F = () => ({ state: 'all', sort: 'number', dir: 'asc', favs: [], q: '' });
export const state = {
  page: 1,
  markComplete: store.get('markComplete', true),
  f: DEFAULT_F(),
  lot: [],
  flash: null,
  seq: 0,
  sel: 0,
  sugg: [],
  nav: 0,
};

export function totals() {
  let distinct = 0, qty = 0, dupCards = 0, dupCopies = 0, value = 0;
  for (const c of cards) {
    if (c.qty > 0) {
      distinct++; qty += c.qty; value += c.qty * c.price;
      if (c.qty > 1) { dupCards++; dupCopies += c.qty; }
    }
  }
  const catalogue = cards.length;
  return {
    catalogue, distinct, qty, dupCards, dupCopies,
    singles: distinct - dupCards, extra: qty - distinct, missing: catalogue - distinct,
    value: Math.round(value * 100) / 100,
  };
}
// L'objectif poursuivi, ou null si la série n'en propose pas : aucun contrôle alors.
export const but = () => (KB.objectifs.liste().length ? KB.objectifs.actif() : null);
export const pct = (o) => Math.floor(o.pct);
// Le classeur suit l'objectif et le vrai rangement (KB.classeur) : une pochette peut rester vide.
export const pages = () => KB.classeur.pages();
export function pageInfo(p) {
  const { cartes: list, garnies: owned, reste, statut } = KB.classeur.etat(p);
  const status = { complete: 'complete', partielle: 'partial', vide: 'empty' }[statut];
  // Une carte garnie dont un tirage manque compte pour moitié dans la charge de la page.
  return { p, list, owned, slots: list.length, status, charge: (owned + list.length - reste) / 2 / (list.length || 1) };
}
// La dernière arrivée : d'abord ce qui a été ajouté pendant la visite, puis la date de première acquisition.
export function lastArrival() {
  return cards.filter((c) => c.qty > 0).sort((a, b) => (b.seq - a.seq) || b.firstAt.localeCompare(a.firstAt) || (b.index - a.index))[0];
}
