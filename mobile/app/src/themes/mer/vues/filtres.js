/** Le sonar : chercher, filtrer, trier. */
import { sansAccent } from '../outils.js';
import { cartes, etat, objectifs } from '../donnees.js';

export const FILTRES = [
  { id: 'toutes', label: 'Toutes', test: function () { return true; } },
  { id: 'possedees', label: 'Possédées', test: function (c) { return c.qty > 0; } },
  { id: 'double', label: 'En double', test: function (c) { return c.qty > 1; } },
  { id: 'manquantes', label: 'Manquantes', test: function (c) { return objectifs.aTrouver(c); } }
];
/** Avec un objectif, une carte déjà possédée peut rester à trouver (sa reverse) : « Manquantes » mentirait. */
export function libelleFiltre(f) { return f.id === 'manquantes' && objectifs.actif().cle ? 'À trouver' : f.label; }
export const TRIS = [
  { id: 'numero', label: 'Numéro', pos: 'n', sens: 'asc', angle: 0 },
  { id: 'valeur', label: 'Valeur', pos: 'e', sens: 'desc', angle: 90 },
  { id: 'quantite', label: 'Quantité', pos: 's', sens: 'desc', angle: 180 },
  { id: 'date', label: 'Date', pos: 'o', sens: 'desc', angle: 270 }
];

function chercher(c, q) {
  if (!q) return true;
  const m = q.match(/^\s*(\d{1,3})\s*(?:\/\s*[A-Za-z0-9]*)?\s*$/);
  if (m) {
    const n = +m[1];
    return c.index === n || (q.indexOf('/') < 0 && m[1].length < 3 && String(c.index).indexOf(m[1]) === 0);
  }
  return sansAccent(c.name).indexOf(sansAccent(q.trim())) >= 0;
}
export function trier(a, b) {
  const s = etat.sens === 'asc' ? 1 : -1;
  let d = 0;
  if (etat.tri === 'valeur') d = a.price - b.price;
  else if (etat.tri === 'quantite') d = a.qty - b.qty;
  else if (etat.tri === 'date') {
    if (!a.lastAt && !b.lastAt) d = 0;
    else if (!a.lastAt) return 1;
    else if (!b.lastAt) return -1;
    else d = a.lastAt.localeCompare(b.lastAt);
  } else d = a.index - b.index;
  return d * s || a.index - b.index;
}
export function filtrees(sansEtat) {
  const f = FILTRES.find(function (x) { return x.id === etat.filtre; });
  return cartes.filter(function (c) {
    return (sansEtat || f.test(c)) && chercher(c, etat.q) && (!etat.banc || c.favorites.indexOf(etat.banc) >= 0);
  });
}

export function roseSVG() {
  const c = 56, pts = [];
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8 - Math.PI / 2, r = i % 4 === 0 ? 50 : i % 2 === 0 ? 30 : 10;
    pts.push((c + r * Math.cos(a)).toFixed(1) + ' ' + (c + r * Math.sin(a)).toFixed(1));
  }
  return '<svg class="rose__svg" viewBox="0 0 112 112" aria-hidden="true"><circle class="cercle" cx="56" cy="56" r="54"/>' +
    '<path class="etoile" d="M' + pts.join(' L') + ' Z"/>' +
    '<g class="aiguille"><path class="n" d="M56 12 L61.5 56 L50.5 56 Z"/><path class="s" d="M56 100 L61.5 56 L50.5 56 Z"/></g>' +
    '<circle class="moyeu" cx="56" cy="56" r="5"/></svg>';
}
