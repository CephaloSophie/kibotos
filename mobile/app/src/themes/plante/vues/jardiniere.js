/** La jardinière des filtres. */
import { $, K, creer, esc, ico, reduit } from '../outils.js';
import { cartes, etat } from '../donnees.js';
import { majParam } from '../adresse.js';
import { FILTRES, TRIS, majGrille } from './grille.js';

function piquetSVG() {
  return '<svg class="forme-p" viewBox="0 0 80 88" preserveAspectRatio="none" aria-hidden="true"><path d="M7 2H73Q78 2 78 7V64L40 86L2 64V7Q2 2 7 2Z"/><circle cx="40" cy="8.5" r="3"/></svg>';
}
function sachetSVG() {
  return '<svg class="forme-s" viewBox="0 0 80 72" preserveAspectRatio="none" aria-hidden="true"><path class="corps" d="M4 15H76L74 70H6Z"/>' +
    '<path class="rabat" d="M4 15L6 4L11 9L16 4L21 9L26 4L31 9L36 4L41 9L46 4L51 9L56 4L61 9L66 4L71 9L74 4L76 15Z"/></svg>';
}

function jardiniereHTML() {
  const comptes = {};
  FILTRES.forEach(function (f) { comptes[f.v] = cartes.filter(function (c) { return f.test(c) && (etat.fav === 'toutes' || c.favorites.indexOf(etat.fav) >= 0); }).length; });
  const favs = [{ id: 'toutes', name: 'Toutes les listes', color: null, count: null }].concat(K.favorites.map(function (f) {
    return { id: f.id, name: f.name, color: f.color, count: cartes.filter(function (c) { return c.favorites.indexOf(f.id) >= 0; }).length };
  }));
  const s = etat.sens[etat.tri];
  return '<header class="volet-tete"><div><h2>La jardinière</h2><p id="j-n"></p></div>' +
    '<button class="btn-rond" type="button" data-act="fermer-filtres" aria-label="Fermer les filtres">' + ico('i-fermer') + '</button></header>' +
    '<section><h3 id="j-montrer">Montrer</h3><div class="plate-bande" role="radiogroup" aria-labelledby="j-montrer">' +
    FILTRES.map(function (f) {
      return '<button type="button" class="piquet-btn" role="radio" aria-checked="' + (etat.filtre === f.v) + '" data-act="filtre" data-v="' + f.v + '">' + piquetSVG() + '<span><b>' + f.lbl + '</b><em>' + comptes[f.v] + '</em></span></button>';
    }).join('') + '</div></section>' +
    '<section><h3><span id="j-tri">Trier par</span><button type="button" class="sens" data-act="sens" aria-label="Ordre : ' + (s > 0 ? 'croissant' : 'décroissant') + ', inverser">' + ico(s > 0 ? 'i-haut' : 'i-bas') + (s > 0 ? 'croissant' : 'décroissant') + '</button></h3>' +
    '<div class="sachets" role="radiogroup" aria-labelledby="j-tri">' +
    TRIS.map(function (t) {
      return '<button type="button" class="sachet-btn" role="radio" aria-checked="' + (etat.tri === t.v) + '" data-act="tri" data-v="' + t.v + '">' + sachetSVG() + ico(t.ico) + '<b>' + t.lbl + '</b></button>';
    }).join('') + '</div></section>' +
    '<section><h3 id="j-fav">Liste de favoris</h3><div class="etiquettes" role="radiogroup" aria-labelledby="j-fav">' +
    favs.map(function (f) {
      return '<button type="button" class="etiq-btn" role="radio" aria-checked="' + (etat.fav === f.id) + '" data-act="fav" data-v="' + f.id + '"' + (f.color ? ' style="--oeil:' + f.color + '"' : '') + '>' + esc(f.name) + (f.count !== null ? ' <small>' + f.count + '</small>' : '') + '</button>';
    }).join('') + '</div></section>';
}

export function ouvrirJardiniere(depuisAdresse) {
  let j = $('#jardiniere');
  if (!j) {
    j = creer('<section class="jardiniere" id="jardiniere" role="region" aria-label="Filtres : la jardinière"></section>');
    $('#flottants').appendChild(j);
  }
  j.innerHTML = jardiniereHTML();
  const b = $('#bordure'); if (b) { b.hidden = true; b.setAttribute('aria-expanded', 'true'); }
  majGrille();
  // la jardinière monte du sol : on amène les résultats juste au-dessus d'elle
  const res = $('#resume');
  if (res) window.scrollTo({ top: Math.max(0, res.getBoundingClientRect().top + window.scrollY - 12), behavior: depuisAdresse || reduit() ? 'auto' : 'smooth' });
  if (!depuisAdresse) { majParam('filtres', true); setTimeout(function () { const c = $('.piquet-btn[aria-checked="true"]', j); if (c) c.focus({ preventScroll: true }); }, 60); }
}
export function rafraichirJardiniere() {
  const j = $('#jardiniere'); if (!j) return;
  const sc = j.scrollTop;
  j.innerHTML = jardiniereHTML(); j.scrollTop = sc;
  majGrille();
}
export function fermerJardiniere() {
  const j = $('#jardiniere'); if (!j) return;
  majParam('filtres', false);
  const b = $('#bordure');
  function fin() { j.remove(); if (b) { b.hidden = false; b.setAttribute('aria-expanded', 'false'); b.focus({ preventScroll: true }); } }
  if (reduit()) fin(); else { j.classList.add('sort'); setTimeout(fin, 210); }
}
