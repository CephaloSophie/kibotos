/** Ce qui s'ouvre par-dessus l'écran. */
import { $, $$, reduced } from './outils.js';
import { sheetHTML } from './vues/classeur.js';
import { cheatsHTML } from './vues/cartes.js';
import { openMenu } from './menu.js';
import { layer, screen } from './pieces.js';
import { paintMap } from './vues/carteDesPages.js';

export function syncOverlays(r) {
  const wantMenu = r.q.menu === '1';
  const wantSheet = r.name === 'classeur' && r.q.reglages === '1';
  const hasMenu = !!layer.querySelector('.menu');
  const hasSheet = !!layer.querySelector('.sheet');
  if (!wantMenu && hasMenu) closeLayer('.menu');
  if (!wantSheet && hasSheet) closeLayer('.sheet, .sheet-back');
  if (wantSheet && !hasSheet) {
    layer.insertAdjacentHTML('beforeend', sheetHTML());
    paintMap();
    setTimeout(function () { const sh = $('.sheet'); if (sh) sh.focus({ preventScroll: true }); }, 30);
  }
  if (wantMenu && !hasMenu) openMenu();
  if (r.name === 'cartes') {
    const open = r.q.filtres === '1';
    const box = $('#cheats');
    const btn = $('.cheat-btn');
    if (box) {
      if (open && box.hidden) { box.innerHTML = cheatsHTML(); box.hidden = false; box.classList.add('enter'); }
      if (!open) box.hidden = true;
      btn.setAttribute('aria-expanded', String(open));
      btn.classList.toggle('on', open);
    }
  }
  screen.inert = wantMenu;
}
function closeLayer(sel) {
  $$(sel, layer).forEach(function (el) {
    if (reduced()) { el.remove(); return; }
    el.classList.add('leaving');
    setTimeout(function () { el.remove(); }, 200);
  });
}
