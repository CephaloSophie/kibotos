/** Les filtres de « Mes cartes ». */
import { aTrouver, cards, state, totaux } from '../donnees.js';
import { K, esc, ico, norm, pastel, pluriel } from '../outils.js';

/** Les étiquettes de « Mes cartes ». Pour un objectif, une carte se cherche encore tant qu'un de ses tirages manque. */
export function vuesFiltre() {
  return [['toutes', 'Toutes', 'var(--ciel)'], ['possedees', 'Possédées', 'var(--sauge)'],
    ['manquantes', KB.objectifs.actif().cle ? 'À trouver' : 'Manquantes', 'var(--lilas)'], ['double', 'En double', 'var(--moutarde)']];
}

export const TRIS = [['numero', 'numéro', 'asc'], ['valeur', 'valeur', 'desc'], ['quantite', 'quantité', 'desc'], ['date', 'date', 'desc']];

export function compteVue(v, t) { return v === 'toutes' ? t.catalogue : v === 'possedees' ? t.distinct : v === 'manquantes' ? cards.filter(aTrouver).length : t.dupCards; }

export function filtresHTML() {
  const t = totaux(), n = listeCartes().length;
  return '<div class="fb-tete"><div><h2>Trier et filtrer</h2><span class="main">' + pluriel(n, 'carte affichée', 'cartes affichées') + ' · décollez, ça s’applique</span></div>' +
      '<button class="fermer" type="button" data-action="fermer-feuille" aria-label="Fermer les filtres">' + ico('fermer') + '</button></div>' +
    '<div class="planche-groupe"><h3>afficher</h3><div class="autocollants autocollants--2">' + vuesFiltre().map(function (v) {
      return '<button class="autoc" type="button" data-vue="' + v[0] + '" aria-pressed="' + (state.vue === v[0]) + '" style="--a:' + v[2] + '">' + v[1] + ' <small>' + compteVue(v[0], t) + '</small></button>';
    }).join('') + '</div></div>' +
    '<div class="planche-groupe"><h3>trier par<button class="autoc autoc--etiq sens" type="button" data-action="sens" aria-label="Ordre ' + (state.sens === 'asc' ? 'croissant' : 'décroissant') + ', toucher pour inverser">' + ico('trier') + (state.sens === 'asc' ? 'croissant ↑' : 'décroissant ↓') + '</button></h3><div class="autocollants">' + TRIS.map(function (s) {
      return '<button class="autoc autoc--etiq" type="button" data-tri="' + s[0] + '" aria-pressed="' + (state.tri === s[0]) + '">' + s[1] + '</button>';
    }).join('') + '</div></div>' +
    '<div class="planche-groupe"><h3>listes de favoris</h3><div class="autocollants">' + K.favorites.map(function (f) {
      const c = cards.filter(function (x) { return x.favorites.indexOf(f.id) >= 0; }).length;
      return '<button class="autoc" type="button" data-fav="' + f.id + '" aria-pressed="' + (state.fav === f.id) + '" style="--a:' + pastel(f.color) + '">' + ico('coeur') + esc(f.name) + ' <small>' + c + '</small></button>';
    }).join('') + '</div></div>' +
    '<div class="planche-pied"><span class="typo">tri ' + TRIS.filter(function (x) { return x[0] === state.tri; })[0][1] + ' ' + (state.sens === 'asc' ? '↑' : '↓') + '</span><button class="btn" type="button" data-action="tout-decoller">Tout décoller</button></div>';
}
export function listeCartes() {
  const q = norm(state.q.trim()), m = q.match(/^0*(\d{1,3})\s*(?:\/\s*[A-Za-z0-9]*)?$/);
  const l = cards.filter(function (c) {
    if (state.vue === 'possedees' && !c.qty) return false;
    if (state.vue === 'manquantes' && !aTrouver(c)) return false;
    if (state.vue === 'double' && c.qty < 2) return false;
    if (state.fav && c.favorites.indexOf(state.fav) < 0) return false;
    if (q) return m ? String(c.index).indexOf(m[1]) === 0 : norm(c.name).indexOf(q) >= 0;
    return true;
  });
  const s = state.sens === 'asc' ? 1 : -1;
  const cle = {
    numero: function (c) { return c.index; },
    valeur: function (c) { return c.price; },
    quantite: function (c) { return c.qty; },
    date: function (c) { return c.lastAt ? Date.parse(c.lastAt) + c.seq : -Infinity; }
  }[state.tri];
  return l.sort(function (a, b) { const x = cle(a), y = cle(b); return x === y ? a.index - b.index : (x < y ? -s : s); });
}
