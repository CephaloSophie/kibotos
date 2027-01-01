/** La croix et les boutons A et B, selon l'écran. */
import { $, reduced } from './outils.js';
import { OBJ, RAYONS, nextMissing, state } from './donnees.js';
import { filtreVoisin, pousserRayon } from './vues/rayon.js';
import { turn } from './vues/tourner.js';
import { VUES, refreshCheats } from './vues/cartes.js';
import { activateTile, moveCursor } from './menu.js';
import { toast } from './toast.js';
import { cur, depth, go, replace, setFlag } from './adresse.js';
import { screen } from './pieces.js';

const ORDER = ['accueil', 'series', 'classeurs', 'cartes'];

function pressFx(el) {
  if (!el) return;
  el.classList.remove('hit');
  void el.offsetWidth;
  el.classList.add('hit');
  setTimeout(function () { el.classList.remove('hit'); }, 160);
}

export function dpad(dir) {
  pressFx($('.dp.' + dir));
  if (cur.q.menu === '1') { moveCursor(dir); return; }
  const sheet = $('.sheet .sh-body');
  const h = dir === 'left' || dir === 'right';
  const step = dir === 'left' || dir === 'up' ? -1 : 1;
  if (cur.name === 'classeur') {
    if (h) { turn(step); return; }
    const p = nextMissing(cur.page, step);
    if (p) turn(0, p); else toast('Toutes les pages sont complètes');
    return;
  }
  // Dans le rayon, ◀ ▶ passent d'une cartouche à l'autre, ▲ ▼ d'un filtre à l'autre.
  if (RAYONS[cur.name]) { if (h) pousserRayon(step); else filtreVoisin(step); return; }
  if (!h) {
    const sc = sheet || screen;
    sc.scrollBy({ top: step * sc.clientHeight * 0.6, behavior: reduced() ? 'auto' : 'smooth' });
    return;
  }
  if (cur.name === 'carte') {
    const c = OBJ.voisine(cur.card, step);
    if (c) replace('#/carte/' + c.index); else toast(step > 0 ? 'Dernière carte' : 'Première carte');
    return;
  }
  if (cur.name === 'cartes') {
    const i = VUES.findIndex(function (v) { return v.id === state.filters.vue; });
    state.filters.vue = VUES[(i + step + VUES.length) % VUES.length].id;
    refreshCheats();
    toast('Vue : ' + VUES.find(function (v) { return v.id === state.filters.vue; }).label);
    return;
  }
  let k = ORDER.indexOf(cur.name);
  if (k < 0) k = 0;
  const nx = ORDER[(k + step + ORDER.length) % ORDER.length];
  replace('#/' + nx);
}

export function btnA() {
  pressFx($('#btnA'));
  if (cur.q.menu === '1') { activateTile($('.menu .sel')); return; }
  setFlag('menu', true);
}
export function back() {
  pressFx($('#btnB'));
  if (cur.q.menu === '1') return setFlag('menu', false);
  if (cur.q.reglages) return setFlag('reglages', false);
  if (cur.q.filtres) return setFlag('filtres', false);
  if (depth() > 0) { history.back(); return; }
  // Fiche ouverte directement (lien, rechargement) : on revient à la liste des cartes.
  if (cur.name === 'carte') { replace('#/cartes'); return; }
  // Ouvrir une autre cartouche recharge la page, sans historique derrière : on la repose au rayon.
  if (cur.name === 'classeur') { replace('#/classeurs'); return; }
  if (cur.name !== 'accueil') { replace('#/accueil'); return; }
  toast('Vous êtes déjà à l’accueil');
}
export function insertCoin() {
  const coin = $('#coin');
  if (!reduced()) {
    coin.classList.remove('drop');
    void coin.offsetWidth;
    coin.classList.add('drop');
  }
  if (cur.name === 'ajout' && cur.q.menu !== '1') { const i = $('#addq'); if (i) i.focus(); return; }
  setTimeout(function () { go('#/ajout'); }, reduced() ? 0 : 180);
}
