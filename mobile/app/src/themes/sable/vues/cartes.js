/** Mes cartes : chercher, tamiser, trier. */
import { $, K, esc, eur, ic, n3, norm, pluriel, src } from '../outils.js';
import { BUT, bilan, cartes, compteFavori, etat } from '../donnees.js';
import { couche, scene } from '../page.js';
import { poserQuery } from '../adresse.js';
import { ditManque, marqueManque, voirNom } from './niches.js';

const VOIR = ['toutes', 'possedees', 'manquantes', 'double'];
export const TRIS = [['numero', 'Numéro', 1], ['valeur', 'Valeur', -1], ['quantite', 'Quantité', -1], ['date', 'Date', -1]];
export function vueCartes(q) {
  const f = etat.f;
  if (VOIR.indexOf(q.get('voir')) >= 0) f.voir = q.get('voir');
  if (q.has('liste')) f.liste = K.favorites.some(function (l) { return l.id === q.get('liste'); }) ? q.get('liste') : '';
  const h = '<section class="vue vue-cartes">' +
    '<header><p class="heure-k"><span class="num">IV</span>Mes cartes</p><h1 class="titre">Mes cartes</h1></header>' +
    '<div class="fouille"><label class="champ">' + ic('loupe') + '<span class="vh">Rechercher une carte</span>' +
    '<input type="search" id="q" inputmode="search" autocomplete="off" placeholder="Nom ou numéro" value="' + esc(f.q) + '">' +
    '<button type="button" class="champ-vider" data-action="vider-q" aria-label="Effacer la recherche"' + (f.q ? '' : ' hidden') + '>' + ic('fermer') + '</button></label>' +
    '<button type="button" class="btn-strates" data-action="strates" aria-expanded="false" aria-controls="strates" aria-label="Filtres et tri : ouvrir les strates">' + ic('strates') + '<span class="btn-strates__t" aria-hidden="true">Filtres</span><span class="pastille" id="pastille" hidden></span></button></div>' +
    '<div class="resume"><p><b id="compte"></b> <span id="resume"></span></p><button type="button" data-action="reinit" id="reinit" hidden>Tout effacer</button></div>' +
    '<button type="button" class="lien-histo" data-kb="historique" aria-haspopup="dialog">' + ic('sablier') + 'Historique : ajouts, échanges, ventes</button>' +
    '<div class="grille" id="grille"></div></section>';
  scene.innerHTML = h;
  couche.innerHTML = '<section class="strates" id="strates" aria-label="Filtres : les strates" aria-hidden="true"></section>';
  $('#q').addEventListener('input', function (e) { f.q = e.target.value; $('[data-action="vider-q"]').hidden = !f.q; majGrille(); });
  majStrates(); majGrille();
  if (q.get('filtres') === '1') ouvrirStrates(true, true);
}
export function majStrates() {
  const f = etat.f, el = $('#strates');
  if (!el) return;
  function galet(groupe, val, lib, actif, compte) {
    return '<button type="button" class="galet" role="radio" aria-checked="' + actif + '" data-action="' + groupe + '" data-v="' + val + '">' +
      '<span>' + lib + '</span>' + (compte != null ? '<em>' + compte + '</em>' : '') + '</button>';
  }
  const b = bilan();
  const comptes = { toutes: b.catalogue, possedees: b.distinct, manquantes: cartes.filter(BUT.aTrouver).length, double: b.dupCards };
  const sensLib = f.sens > 0 ? 'croissant' : 'décroissant';
  el.innerHTML =
    '<div class="strate strate-1"><div class="strate-nom"><h3 id="sn-voir">Montrer</h3><p class="strates-compte" id="strates-compte"></p>' +
    '<button type="button" class="rond rond-petit" data-action="strates" aria-label="Refermer les strates">' + ic('fermer') + '</button></div><div class="galets" role="radiogroup" aria-labelledby="sn-voir">' +
    VOIR.map(function (v) { return galet('voir', v, voirNom(v), f.voir === v, comptes[v]); }).join('') + '</div></div>' +
    '<div class="strate strate-2"><div class="strate-nom"><h3 id="sn-tri">Trier par</h3><button type="button" class="sens" data-action="sens" aria-label="Ordre : ' + sensLib + ', inverser">' + ic('trier') + sensLib + '</button></div>' +
    '<div class="galets galets-4" role="radiogroup" aria-labelledby="sn-tri">' +
    TRIS.map(function (t) { return galet('tri', t[0], t[1], f.tri === t[0]); }).join('') + '</div></div>' +
    '<div class="strate strate-3"><div class="strate-nom"><h3 id="sn-fav">Liste de favoris</h3></div><div class="galets" role="radiogroup" aria-labelledby="sn-fav">' +
    galet('liste', '', 'Toutes les cartes', !f.liste, null) +
    K.favorites.map(function (l) { return galet('liste', l.id, esc(l.name), f.liste === l.id, compteFavori(l.id)); }).join('') + '</div></div>';
}
function filtrer() {
  const f = etat.f;
  let l = cartes.filter(function (c) {
    if (f.voir === 'possedees' && !c.qty) return false;
    if (f.voir === 'manquantes' && !BUT.aTrouver(c)) return false;
    if (f.voir === 'double' && c.qty < 2) return false;
    if (f.liste && c.favorites.indexOf(f.liste) < 0) return false;
    return true;
  });
  const q = norm(f.q).trim();
  if (q) {
    const m = q.match(/^0*(\d+)(?:\s*\/\s*[A-Za-z0-9]*)?$/);
    l = l.filter(function (c) { return m ? (String(c.index).indexOf(m[1]) === 0) : norm(c.name).indexOf(q) >= 0; });
    if (m) l.sort(function (a, b) { return (b.index === +m[1]) - (a.index === +m[1]); });
  }
  const s = f.sens;
  const cle = {
    numero: function (c) { return c.index; }, valeur: function (c) { return c.price; },
    quantite: function (c) { return c.qty; }, date: function (c) { return c.lastAt || ''; }
  }[f.tri];
  if (!(q && /^\d/.test(q) && f.tri === 'numero')) {
    l.sort(function (a, b) {
      const x = cle(a), y = cle(b);
      const d = typeof x === 'string' ? x.localeCompare(y) : x - y;
      return d * s || a.index - b.index;
    });
  }
  return l;
}
export function majGrille() {
  const l = filtrer(), f = etat.f, g = $('#grille');
  if (!g) return;
  g.innerHTML = l.length ? l.map(tuile).join('') :
    '<div class="desert">' + ic('vent') + '<p>Rien sous ce sable.<br>Essayez un autre nom ou numéro.</p></div>';
  $('#compte').textContent = pluriel(l.length, 'carte', 'cartes');
  const sc = $('#strates-compte'); if (sc) sc.textContent = pluriel(l.length, 'carte', 'cartes');
  const voirLib = f.voir === 'toutes' ? 'Toutes les cartes' : voirNom(f.voir);
  const triLib = { numero: 'par numéro', valeur: 'par valeur', quantite: 'par quantité', date: 'par date' }[f.tri];
  const liste = f.liste ? K.favorites.filter(function (x) { return x.id === f.liste; })[0] : null;
  $('#resume').textContent = '· ' + voirLib.toLowerCase() + ' · ' + triLib + (f.sens > 0 ? ', croissant' : ', décroissant') + (liste ? ' · ' + liste.name : '') + (f.q ? ' · « ' + f.q + ' »' : '');
  const actifs = (f.voir !== 'toutes') + (f.tri !== 'numero' || f.sens !== 1) + !!f.liste;
  const p = $('#pastille'); p.hidden = !actifs; p.textContent = actifs;
  $('#reinit').hidden = !(actifs || f.q);
}
function tuile(c) {
  if (!c.qty) {
    return '<a class="tuile manque" href="#/carte/' + c.index + '" aria-label="' + n3(c) + ', ' + esc(c.name) + ', manquante">' +
      '<span class="tuile-img"><span class="creux"><span class="grave">' + n3(c) + '</span></span></span>' +
      '<span class="tuile-nom">' + esc(c.name) + '</span><span class="tuile-meta">' + eur.format(c.price) + '</span></a>';
  }
  return '<a class="tuile" href="#/carte/' + c.index + '" aria-label="' + n3(c) + ', ' + esc(c.name) + ', ' + pluriel(c.qty, 'exemplaire', 'exemplaires') + ditManque(c) + '">' +
    '<span class="tuile-img"><img src="' + src(c) + '" alt="" loading="lazy" width="63" height="88">' + (c.qty > 1 ? '<span class="qte">×' + c.qty + '</span>' : '') + marqueManque(c) + '</span>' +
    '<span class="tuile-nom">' + esc(c.name) + '</span><span class="tuile-meta">' + n3(c) + ' · ' + eur.format(c.price) + '</span></a>';
}
export function ouvrirStrates(on, instant) {
  const el = $('#strates'), b = $('.btn-strates');
  if (!el) return;
  if (instant) { el.style.transition = 'none'; requestAnimationFrame(function () { requestAnimationFrame(function () { el.style.transition = ''; }); }); }
  el.classList.toggle('ouverte', on);
  el.setAttribute('aria-hidden', String(!on));
  document.documentElement.classList.toggle('strates-ouvertes', on);
  if (b) b.setAttribute('aria-expanded', String(on));
  poserQuery('filtres', on);
  const hauteur = on ? el.offsetHeight : 0;
  $('.vue-cartes').style.paddingBottom = on ? (hauteur + 24) + 'px' : '';
  if (on && !instant) setTimeout(function () { const x = $('#strates .galet[aria-checked="true"]'); if (x) x.focus({ preventScroll: true }); }, 350);
}
