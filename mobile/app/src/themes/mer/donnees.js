/** La série affichée : cartes, pages, totaux, et ce que l'écran retient. */
import { K, lireBool } from './outils.js';

// Les cartes du noyau, pas une copie : KB.objectifs compte sur elles, un ajout s'y voit aussitôt.
export const cartes = K.cards;
export const parIndex = new Map(cartes.map(function (c) { return [c.index, c]; }));
export const serieReelle = K.series.find(function (s) { return s.id === K.currentSeriesId; }) || K.series[0];
export const ROWS = serieReelle.binder.rows, COLS = serieReelle.binder.cols;

export const etat = {
  route: null,
  marquer: lireBool('mer.marquer', true),
  filtre: 'toutes', tri: 'numero', sens: 'asc', banc: null, q: '',
  lot: []
};

export function totaux() {
  const t = { distinct: 0, qty: 0, valeur: 0, doubles: 0 };
  cartes.forEach(function (c) {
    if (!c.qty) return;
    t.distinct++; t.qty += c.qty; t.valeur += c.price * c.qty;
    if (c.qty > 1) t.doubles++;
  });
  t.valeur = Math.round(t.valeur * 100) / 100;
  t.trop = t.qty - t.distinct;
  return t;
}

export const objectifs = KB.objectifs;
export function nbPages() { return KB.classeur.pages(); }
function cartesDePage(p) { return KB.classeur.cartes(p); }
/** `vides` : pochettes sans carte ; `tirages` : ceux qui manquent à des cartes déjà là ; `faites` : plus rien à y trouver. */
export function statutPage(p) {
  const st = { page: p, slots: 0, vides: 0, faites: 0, tirages: [] };
  cartesDePage(p).forEach(function (c) {
    st.slots++;
    if (!c.qty) st.vides++;
    if (!objectifs.aTrouver(c)) st.faites++;
    st.tirages = st.tirages.concat(objectifs.manque(c));
  });
  st.status = KB.classeur.etat(p).statut;
  return st;
}
