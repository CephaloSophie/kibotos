/** Choisir un écran, au doigt ou à la croix. */
import { $, $$, K, esc } from './outils.js';
import { CARDS, OBJ, state } from './donnees.js';
import { ic } from './sprites.js';
import { cur, depth, fermerPuis, suivreAdresse } from './adresse.js';
import { layer } from './pieces.js';

const MENU_MAIN = [
  { id: 'accueil', icon: 'borne', label: 'Accueil', meta: function () { const a = OBJ.actif(); return a.owned + '/' + a.total; }, go: function () { return '#/accueil'; } },
  { id: 'series', icon: 'etagere', label: 'Mes séries', meta: function () { return K.series.length + (K.series.length > 1 ? ' séries' : ' série'); }, go: function () { return '#/series'; } },
  { id: 'classeurs', icon: 'classeur', label: 'Mes classeurs', meta: function () { return K.mesClasseurs.length + (K.mesClasseurs.length > 1 ? ' classeurs' : ' classeur'); }, go: function () { return '#/classeurs'; } },
  { id: 'cartes', icon: 'cartes', label: 'Mes cartes', meta: function () { return CARDS.length + ' cartes'; }, go: function () { return '#/cartes'; } },
];
// Doublons et favoris sont des filtres de « Mes cartes » ; échanges et historique vivent sur la fiche et dans « Mes cartes ».
const MENU_BONUS = [
  { id: 'verifier', icon: 'viseur', label: 'Vérifier une carte', kb: 'verifier' },
  { id: 'carnet', icon: 'echange', label: 'Carnet d’échange', kb: 'carnet' },
  { id: 'catalogue', icon: 'livre', label: 'Catalogue des séries', kb: 'catalogue' },
  { id: 'reglages', icon: 'dip', label: 'Réglages', kb: 'reglages' },
];
export function openMenu() {
  const here = cur.name === 'carte' ? 'cartes' : cur.name === 'classeur' ? 'classeurs' : cur.name;
  const html = '' +
    '<section class="menu" role="dialog" aria-modal="true" aria-labelledby="menu-t">' +
      '<header class="m-head"><h2 class="m-title" id="menu-t">Choisir un écran</h2>' +
        '<p class="m-help">Touchez un écran — ou la croix pour choisir, puis <b class="kA">A</b></p></header>' +
      '<div class="m-sec"><h3 class="m-k">Outils et catalogue</h3><div class="m-bonus">' +
        MENU_BONUS.map(function (b) {
          return '<button type="button" class="tile sm" data-tile="' + b.id + '"' + (b.go ? ' data-go="' + b.go + '"' : ' data-k="' + esc(b.kb) + '"') + '>' + ic(b.icon, 't-ic') + '<span class="t-l">' + b.label + '</span></button>';
        }).join('') +
      '</div></div>' +
      '<div class="m-sec"><h3 class="m-k">Vos écrans</h3><div class="m-main">' +
        MENU_MAIN.map(function (m) {
          return '<button type="button" class="tile lg' + (m.id === here ? ' here' : '') + '" data-tile="' + m.id + '" data-go="' + m.go() + '">' +
            ic(m.icon, 't-ic') + '<span class="t-tx"><span class="t-l">' + m.label + '</span><span class="t-m">' + m.meta() + '</span></span>' +
            (m.id === here ? '<span class="t-here">Ici</span>' : '') + '</button>';
        }).join('') +
      '</div>' +
      '<button type="button" class="tile coin-tile' + (here === 'ajout' ? ' here' : '') + '" data-tile="ajout" data-go="#/ajout">' + ic('piece', 't-ic') +
        '<span class="t-tx"><span class="t-l">Insert coin</span><span class="t-m">Ajouter des cartes</span></span></button></div>' +
    '</section>';
  layer.insertAdjacentHTML('beforeend', html);
  const sel = here === 'ajout' ? 'ajout' : here;
  selectTile(sel);
}
export function selectTile(id) {
  const tiles = $$('.menu [data-tile]');
  tiles.forEach(function (t) { t.classList.toggle('sel', t.dataset.tile === id); });
  state.menuSel = id;
  const el = $('.menu [data-tile="' + id + '"]');
  if (el) el.focus({ preventScroll: false });
}
export function moveCursor(dir) {
  const tiles = $$('.menu [data-tile]');
  const from = $('.menu .sel') || tiles[0];
  const a = from.getBoundingClientRect();
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bestD = Infinity;
  tiles.forEach(function (t) {
    if (t === from) return;
    const b = t.getBoundingClientRect();
    const bx = b.left + b.width / 2, by = b.top + b.height / 2;
    const dx = bx - ax, dy = by - ay;
    const ok = dir === 'left' ? dx < -4 : dir === 'right' ? dx > 4 : dir === 'up' ? dy < -4 : dy > 4;
    if (!ok) return;
    const main = dir === 'left' || dir === 'right' ? Math.abs(dx) : Math.abs(dy);
    const cross = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
    const d = main + cross * 2.2;
    if (d < bestD) { bestD = d; best = t; }
  });
  if (best) selectTile(best.dataset.tile);
}
export function activateTile(el) {
  if (!el) return;
  // Le menu se referme d'abord : la feuille du noyau s'ouvre sur l'écran, pas sur le menu.
  if (el.dataset.k) { const k = el.dataset.k; fermerPuis('menu', function () { KB.aller(k); }); return; }
  const target = el.dataset.go;
  // On ferme le menu en remplaçant son entrée d'historique par la destination.
  const d = depth();
  history.replaceState({ d: d }, '', target);
  suivreAdresse();
}
