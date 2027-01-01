/** La série affichée : cartes, pages, totaux, et ce que l'écran retient. */
import { K } from './outils.js';

export const SERIE = K.series.find((s) => s.id === K.currentSeriesId) || K.series[0];
export const BUT = KB.objectifs;
export const BIBLIO = KB.bibliotheque;
// Les cartes du noyau, sans copie : ses objectifs se recomptent dès qu'une quantité change ici.
export const cards = K.cards;
for (const c of cards) c.seq = 0;
export const byIndex = new Map(cards.map((c) => [c.index, c]));
export const FAVS = K.favorites;
let SEQ = 0;
export const prochaineSeq = () => { SEQ += 1; return SEQ; };

export const store = {
  get(k, d) { try { const v = localStorage.getItem(`kibotos-feu:${k}`); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(`kibotos-feu:${k}`, v); } catch (e) { /* stockage refusé : tant pis, on garde en mémoire */ } },
};

const TOUTES = [1, 1, 1, 1, 1, 1, 1, 1];
// Pour un objectif, une carte possédée peut encore manquer d'un tirage : « À trouver » ne se lit pas sur
// la seule quantité, et laisse donc toute la jauge ouverte.
export const PRESETS = [
  { id: 'toutes', label: () => 'Toutes', levels: () => TOUTES },
  { id: 'manquantes', label: () => (BUT.actif().cle ? 'À trouver' : 'Manquantes'), levels: () => (BUT.actif().cle ? TOUTES : [1, 0, 0, 0, 0, 0, 0, 0]), garde: BUT.aTrouver },
  { id: 'possedees', label: () => 'Possédées', levels: () => [0, 1, 1, 1, 1, 1, 1, 1] },
  { id: 'double', label: () => 'En double', levels: () => [0, 0, 1, 1, 1, 1, 1, 1] },
];
export const TRIS = [
  { id: 'numero', label: 'Numéro', sens: 1 },
  { id: 'valeur', label: 'Valeur', sens: -1 },
  { id: 'quantite', label: 'Quantité', sens: -1 },
  { id: 'date', label: 'Date', sens: -1 },
];
// Chaleur d'une carte = son nombre d'exemplaires : de la cendre froide (0) au blanc (7 et plus).
export const HEAT = ['#8fa3b3', '#e0502b', '#f2632a', '#ff7a1f', '#ff982e', '#ffb340', '#ffd06a', '#fff0c2'];

export const S = {
  hand: store.get('main', 'droite') === 'gauche' ? 'gauche' : 'droite',
  mark: store.get('marque', '1') === '1',
  view: '', page: 1, reglages: false, drawer: false,
  f: { preset: 'toutes', levels: TOUTES.slice(), q: '', tri: 'numero', sens: 1, fav: '' },
  lot: [], hot: 0,
  quoi: 'classeurs', livres: [], rayon: null, cherche: false,
  forge: false, geo: null,
};

export function totals() {
  const t = { catalogue: cards.length, distinct: 0, qty: 0, singles: 0, dupCards: 0, dupCopies: 0, value: 0, catalogValue: 0 };
  for (const c of cards) {
    t.catalogValue += c.price;
    if (!c.qty) continue;
    t.distinct++; t.qty += c.qty; t.value += c.qty * c.price;
    if (c.qty === 1) t.singles++; else { t.dupCards++; t.dupCopies += c.qty; }
  }
  t.extra = t.qty - t.distinct;
  return t;
}
// Le classeur range les cartes de l'objectif poursuivi comme sur l'étagère (KB.classeur) : une pochette peut rester vide.
export const pages = () => KB.classeur.pages();
const pageCards = (p) => KB.classeur.cartes(p);
/** Une page : pochettes garnies, cartes encore à trouver (absentes, ou un tirage en moins), état. */
export function pageInfo(p) {
  const { garnies: owned, reste, cartes, statut: status } = KB.classeur.etat(p);
  return { page: p, owned, reste, slots: cartes.length, status };
}
export function pageStats() {
  const s = { complete: 0, partielle: 0, vide: 0 };
  for (let p = 1, n = pages(); p <= n; p++) s[pageInfo(p).status]++;
  return s;
}
export function nextMissing(from) {
  const n = pages();
  for (let k = 1; k <= n; k++) {
    const p = ((from - 1 + k) % n) + 1;
    const c = pageCards(p).find(BUT.aTrouver);
    if (c) return { page: p, card: c };
  }
  return null;
}
export const lastArrivals = () => cards.filter((c) => c.qty > 0)
  .sort((a, b) => (b.lastAt || '').localeCompare(a.lastAt || '') || b.seq - a.seq || b.index - a.index);
