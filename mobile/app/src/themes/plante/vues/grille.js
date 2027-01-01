/** Les cartes filtrées et triées, et ce que disent les filtres. */
import { aTrouver, cartes, etat } from '../donnees.js';
import { $, K, esc, ico, p3, plat, pluriel, src } from '../outils.js';
import { contour } from '../cachets.js';
import { bandeTirage, libelleCarte } from './planche.js';

export const FILTRES = [
  { v: 'toutes', lbl: 'Toutes', test: function () { return true; } },
  { v: 'possedees', lbl: 'Possédées', test: function (c) { return c.qty > 0; } },
  { v: 'manquantes', get lbl() { return KB.objectifs.actif().cle ? 'À trouver' : 'Manquantes'; }, test: aTrouver },
  { v: 'double', lbl: 'En double', test: function (c) { return c.qty > 1; } }
];

export const TRIS = [
  { v: 'numero', lbl: 'Numéro', ico: 'i-numero' },
  { v: 'valeur', lbl: 'Valeur', ico: 'i-valeur' },
  { v: 'quantite', lbl: 'Quantité', ico: 'i-quantite' },
  { v: 'date', lbl: 'Date', ico: 'i-date' }
];

function listeCartes() {
  const f = FILTRES.find(function (x) { return x.v === etat.filtre; });
  const s = etat.sens[etat.tri];
  const l = cartes.filter(function (c) {
    return f.test(c) && (etat.fav === 'toutes' || c.favorites.indexOf(etat.fav) >= 0) && correspond(c, etat.q);
  });
  const cmp = {
    numero: function (a, b) { return (a.index - b.index) * s; },
    valeur: function (a, b) { return (a.price - b.price) * s || a.index - b.index; },
    quantite: function (a, b) { return (a.qty - b.qty) * s || a.index - b.index; },
    date: function (a, b) {
      if (!a.lastAt && !b.lastAt) return a.index - b.index;
      if (!a.lastAt) return 1; if (!b.lastAt) return -1;
      return (a.lastAt.localeCompare(b.lastAt) || a.seq - b.seq) * s || a.index - b.index;
    }
  }[etat.tri];
  return l.sort(cmp);
}

function vignette(c) {
  const leg = '<span class="v-leg"><b>' + p3(c.index) + '</b><span>' + esc(c.name) + '</span></span>';
  if (c.qty) {
    return '<a class="vignette" href="#/carte/' + c.index + '" aria-label="' + libelleCarte(c) + '">' +
      '<span class="v-img"><img src="' + src(c) + '" alt="" width="444" height="620" loading="lazy"><span class="bande b1"></span>' + bandeTirage(c) + (c.qty > 1 ? '<span class="qte">×' + c.qty + '</span>' : '') + '</span>' + leg + '</a>';
  }
  return '<a class="vignette manque" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + p3(c.index) + ' : manquante">' +
    '<span class="v-img">' + contour(c.index) + '<span class="vide-num">' + p3(c.index) + '</span><span class="vide-etiq"><small>à récolter</small></span></span>' + leg + '</a>';
}

function libelleFiltres() {
  const f = FILTRES.find(function (x) { return x.v === etat.filtre; }).lbl;
  const t = TRIS.find(function (x) { return x.v === etat.tri; }).lbl.toLowerCase();
  const fav = etat.fav === 'toutes' ? '' : ' · ' + K.favorites.find(function (x) { return x.id === etat.fav; }).name;
  return f + ' · par ' + t + (etat.sens[etat.tri] > 0 ? ' ↑' : ' ↓') + fav + (etat.q ? ' · « ' + etat.q + ' »' : '');
}

export function majGrille() {
  const l = listeCartes();
  const g = $('#grille');
  if (!g) return;
  g.innerHTML = l.length ? l.map(vignette).join('') : '<p class="rien">' + ico('i-graine') + 'Rien n’a germé ici.<br>Essayez un autre filtre.</p>';
  $('#resume').innerHTML = '<b>' + l.length + '</b> ' + (l.length > 1 ? 'cartes' : 'carte') + ' · ' + esc(libelleFiltres());
  const bn = $('#b-n'); if (bn) bn.textContent = l.length;
  const bs = $('#b-s'); if (bs) bs.textContent = libelleFiltres();
  const jn = $('#j-n'); if (jn) jn.textContent = pluriel(l.length, 'carte affichée', 'cartes affichées');
}
export function correspond(c, q) {
  if (!q) return true;
  const m = q.trim().match(/^0*(\d+)\s*(\/\s*[A-Za-z0-9]*)?$/);
  if (m) {
    const n = m[1];
    return m[2] ? c.index === Number(n) : (String(c.index).indexOf(n) === 0);
  }
  return plat(c.name).indexOf(plat(q.trim())) >= 0;
}
