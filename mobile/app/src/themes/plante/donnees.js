/** La série affichée : cartes, pages, totaux, et ce que l'écran retient. */
import { K, lire, pluriel } from './outils.js';

// Les cartes du noyau elles-mêmes, pas une copie : KB.objectifs compte sur elles, la feuille « Tirages » les met à jour.
export const cartes = K.cards;
cartes.forEach(function (c) { c.seq = 0; });
export const parIndex = new Map(cartes.map(function (c) { return [c.index, c]; }));
export const serie = K.series.find(function (s) { return s.id === K.currentSeriesId; }) || K.series[0];
export const FAV1 = K.favorites[0] && K.favorites[0].id;
export const FAV1_NOM = K.favorites[0] ? K.favorites[0].name : 'Favoris';
export const AUJOURDHUI = K.today;

export const etat = {
  filtre: 'toutes', tri: 'numero', sens: { numero: 1, valeur: -1, quantite: -1, date: -1 }, fav: 'toutes', q: '',
  marquer: lire('plante.marquer', true),
  lot: [], page: 1, seq: 0, precedente: '#/accueil', route: ''
};

export function totaux() {
  const t = { catalogue: cartes.length, qty: 0, distinct: 0, singles: 0, dupCards: 0, dupCopies: 0, val: 0 };
  cartes.forEach(function (c) {
    if (!c.qty) return;
    t.distinct++; t.qty += c.qty; t.val += c.qty * c.price;
    if (c.qty === 1) t.singles++; else { t.dupCards++; t.dupCopies += c.qty; }
  });
  t.trop = t.qty - t.distinct;
  return t;
}

/* Le classeur range les cartes de l'objectif poursuivi comme sur l'étagère (KB.classeur) : une pochette peut rester vide. */
export function nbPages() { return KB.classeur.pages(); }
export function cartesPage(p) { return KB.classeur.cartes(p); }
export function aTrouver(c) { return KB.objectifs.aTrouver(c); }
export function statutPage(p) {
  const e = KB.classeur.etat(p);
  return { page: p, owned: e.garnies, slots: e.cartes.length, reste: e.reste, statut: e.statut };
}
/** Un objectif demande aussi des tirages de cartes qu'on a déjà : elles ne « manquent » pas, elles sont à trouver. */
export function resteTxt(n) { return KB.objectifs.actif().cle ? n + ' à trouver' : pluriel(n, 'manquante', 'manquantes'); }
export function prochaineATrouver(depuis) {
  const nb = nbPages();
  for (let k = 1; k <= nb; k++) {
    const p = ((depuis - 1 + k) % nb) + 1;
    const c = cartesPage(p).find(aTrouver);
    if (c) return { page: p, carte: c };
  }
  return null;
}
