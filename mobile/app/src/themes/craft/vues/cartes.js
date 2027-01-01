/** Mes cartes : trier, filtrer, coller. */
import { $, K, esc, hasard, ico, int, pad3, pastel, pluriel, src } from '../outils.js';
import { state, totaux } from '../donnees.js';
import { ditManque, languette } from '../objectif.js';
import { VUES } from '../registre.js';
import { Feuille } from './feuille.js';
import { TRIS, compteVue, listeCartes, vuesFiltre } from './filtres.js';

function tuile(c) {
  const leg = '<span class="tuile-leg"><span class="typo">' + pad3(c.index) + '</span><span>' + esc(c.name) + '</span></span>';
  if (c.qty > 0) {
    return '<a class="tuile" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + c.index + ', ' + pluriel(c.qty, 'exemplaire', 'exemplaires') + ditManque(c) + '">' +
      '<span class="tuile-img"><img src="' + src(c) + '" alt="" loading="lazy"><i class="coins" style="--c:12px"></i>' + languette(c) + '</span>' +
      (c.qty > 1 ? '<span class="pastille">×' + c.qty + '</span>' : '') +
      (c.favorites.length ? ico('coeur', 'tuile-coeur') : '') + leg + '</a>';
  }
  return '<a class="tuile tuile--manquante" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + c.index + ', manquante">' +
    '<span class="tuile-img"><img src="' + src(c) + '" alt="" loading="lazy"><span class="calque" style="--r:' + ((hasard(c.index) - 0.5) * 3).toFixed(1) + 'deg"><span class="main">à trouver</span></span></span>' + leg + '</a>';
}
function collesHTML() {
  const v = vuesFiltre().filter(function (x) { return x[0] === state.vue; })[0];
  const tri = TRIS.filter(function (x) { return x[0] === state.tri; })[0];
  const f = K.favorites.filter(function (x) { return x.id === state.fav; })[0];
  return '<span class="colle" style="--a:' + v[2] + ';--r:-2deg">' + v[1] + '</span>' +
    '<span class="colle colle--etiq" style="--r:1.5deg">' + tri[1] + ' ' + (state.sens === 'asc' ? '↑' : '↓') + '</span>' +
    (f ? '<span class="colle" style="--a:' + pastel(f.color) + ';--r:-1deg">♥ ' + esc(f.name) + '</span>' : '');
}
function guirlandeHTML() {
  const t = totaux(), rot = [-3, 2.2, -1.8, 2.8];
  return vuesFiltre().map(function (v, i) {
    return '<button class="etiq-ficelle" type="button" data-vue="' + v[0] + '" aria-pressed="' + (state.vue === v[0]) + '" style="--r:' + rot[i] + 'deg"><span>' + v[1] + '</span><small>' + compteVue(v[0], t) + '</small></button>';
  }).join('');
}
VUES.cartes = {
  html: function () {
    const t = totaux();
    return '<header class="tete"><div><h1 class="titre">Mes cartes</h1><p class="main">' + t.distinct + ' sur ' + t.catalogue + ' · ' + int(t.qty) + ' exemplaires</p></div></header>' +
      '<div class="recherche"><label class="vh" for="champRecherche">Rechercher une carte par nom ou numéro</label>' + ico('loupe') +
        '<input id="champRecherche" type="search" inputmode="search" autocomplete="off" enterkeyhint="search" placeholder="un nom, ou ' + esc(K.exempleIndex + ', ' + K.exemple) + '…" value="' + esc(state.q) + '">' +
        '<button class="effacer" type="button" data-action="effacer" aria-label="Effacer la recherche"' + (state.q ? '' : ' hidden') + '>' + ico('fermer') + '</button></div>' +
      '<div class="guirlande" id="guirlande" role="group" aria-label="Afficher">' + guirlandeHTML() + '</div>' +
      '<div class="barre-outils"><button class="btn btn-filtres" type="button" data-action="filtres" aria-expanded="false">' + ico('etiquette') + 'Trier · filtrer</button>' +
        '<div class="colles" id="colles" aria-label="Autocollants appliqués">' + collesHTML() + '</div></div>' +
      '<p class="compte" id="compte" aria-live="polite"></p>' +
      '<button class="btn lien-histo" type="button" data-kb="historique" aria-haspopup="dialog">' + ico('historique') + '<span>Historique <small>ajouts, échanges, ventes</small></span></button>' +
      '<div class="grille" id="grille"></div>';
  },
  apres: function () { majGrille(); }
};
export function majGrille() {
  const g = $('#grille'); if (!g) return;
  const l = listeCartes();
  g.innerHTML = l.length ? l.map(tuile).join('') : '<div class="vide-etat" style="grid-column:1/-1"><p class="main">Rien dans ce tiroir.</p><p class="typo">Essayez une autre étiquette ou décollez les autocollants.</p></div>';
  $('#compte').textContent = pluriel(l.length, 'carte', 'cartes') + (state.q ? ' pour « ' + state.q + ' »' : '');
  $('#colles').innerHTML = collesHTML();
  $('#guirlande').innerHTML = guirlandeHTML();
  const eff = $('[data-action="effacer"]'); if (eff) eff.hidden = !state.q;
  if (Feuille.actuelle === 'filtres') Feuille.rendre();
}
