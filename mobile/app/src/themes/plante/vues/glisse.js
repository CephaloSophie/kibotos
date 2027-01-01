/** Tourner la planche au doigt. */
import { $ } from '../outils.js';
import { etat, nbPages } from '../donnees.js';
import { HORS, couper, jouer, preparer } from './tourner.js';

export function brancherGlisse(pile) {
  let d = null, bloquerClic = false;
  pile.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    d = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), actif: false, t: null, dx: 0 };
  });
  pile.addEventListener('pointermove', function (e) {
    if (!d || e.pointerId !== d.id) return;
    let dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (!d.actif) {
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        d.actif = true;
        try { pile.setPointerCapture(e.pointerId); } catch (err) { /* rien */ }
        couper();
        d.sens = dx < 0 ? 1 : -1;
        const cible = etat.page + d.sens;
        d.t = (cible >= 1 && cible <= nbPages()) ? preparer(cible) : null;
      } else if (Math.abs(dy) > 14) { d = null; return; } else return;
    }
    const W = pile.offsetWidth;
    dx = d.sens > 0 ? Math.min(dx, 0) : Math.max(dx, 0);
    d.dx = dx; d.t1 = performance.now();
    const cur = $('.planche.courante', pile);
    if (!d.t) { cur.style.transform = 'translateX(' + (dx * 0.18) + 'px)'; return; }
    const k = Math.abs(dx) / W;
    if (d.sens > 0) {
      d.t.ancienne.classList.add('levee');
      d.t.ancienne.style.transform = 'translate(' + dx + 'px, ' + (-k * 22).toFixed(1) + 'px) rotate(' + (-k * 9).toFixed(2) + 'deg) scale(' + (1 + Math.min(k, .3) * 0.08).toFixed(3) + ')';
    } else {
      const x = -1.28 * W + dx * 1.15;
      d.t.nouvelle.classList.add('levee');
      d.t.nouvelle.style.transform = 'translate(' + Math.min(0, x).toFixed(1) + 'px, ' + ((1 - k) * 16).toFixed(1) + 'px) rotate(' + (-(1 - k) * 11).toFixed(2) + 'deg)';
    }
  });
  function fin(e, annule) {
    if (!d || (e && e.pointerId !== d.id)) return;
    const g = d; d = null;
    if (!g.actif) return;
    bloquerClic = true; setTimeout(function () { bloquerClic = false; }, 350);
    const cur = $('.planche.courante', pile);
    if (!g.t) { cur.animate([{ transform: cur.style.transform || 'none' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' }); cur.style.transform = ''; return; }
    const W = pile.offsetWidth;
    const v = Math.abs(g.dx) / Math.max(1, (g.t1 || performance.now()) - g.t0);
    const mobile = g.sens > 0 ? g.t.ancienne : g.t.nouvelle;
    const depart = mobile.style.transform || 'none';
    if (!annule && (Math.abs(g.dx) > W * 0.24 || (v > 0.55 && Math.abs(g.dx) > 30))) {
      jouer(g.t, depart);
    } else {
      mobile.style.transform = '';
      const retour = mobile.animate([{ transform: depart }, { transform: g.sens > 0 ? 'none' : HORS }], { duration: 260, easing: 'ease-out' });
      retour.onfinish = function () { g.t.nouvelle.remove(); g.t.ancienne.classList.remove('levee'); };
    }
  }
  pile.addEventListener('pointerup', function (e) { fin(e, false); });
  pile.addEventListener('pointercancel', function (e) { fin(e, true); });
  pile.addEventListener('click', function (e) { if (bloquerClic) { e.preventDefault(); e.stopPropagation(); } }, true);
}
