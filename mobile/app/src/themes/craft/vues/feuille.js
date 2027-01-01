/** La feuille qui se plie en tournant. */
import { $, reduit } from '../outils.js';
import { reglagesHTML } from './reglages.js';
import { poserQuery } from '../adresse.js';
import { filtresHTML } from './filtres.js';
import { leverVoile, poserVoile } from '../voile.js';

export function couper(pts, f, s) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const A = pts[i], B = pts[(i + 1) % pts.length], fa = s * f(A[0], A[1]), fb = s * f(B[0], B[1]);
    if (fa >= 0) out.push(A);
    if ((fa >= 0) !== (fb >= 0)) { const u = fa / (fa - fb); out.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]); }
  }
  return out;
}
export function poly(pts) { return 'polygon(' + pts.map(function (p) { return p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px'; }).join(', ') + ')'; }

export const Feuille = {
  actuelle: null,
  montrer: function (quoi, parApp) {
    const el = $('#feuilleBas');
    if (quoi === this.actuelle) { if (quoi) this.rendre(); return; }
    this.actuelle = quoi;
    const bouton = $('[data-action="filtres"]'); if (bouton) bouton.setAttribute('aria-expanded', String(quoi === 'filtres'));
    if (!quoi) {
      if (el.hidden) return;
      leverVoile('reglages');
      if (reduit()) el.hidden = true;
      else { el.classList.add('part'); setTimeout(function () { if (!Feuille.actuelle) { el.hidden = true; el.classList.remove('part'); } }, 260); }
      return;
    }
    el.classList.remove('part', 'fb--fiche', 'fb--planche');
    el.classList.add(quoi === 'reglages' ? 'fb--fiche' : 'fb--planche');
    el.setAttribute('aria-label', quoi === 'reglages' ? 'Réglages du classeur' : 'Trier et filtrer');
    el.setAttribute('aria-modal', quoi === 'reglages' ? 'true' : 'false');
    this.rendre();
    el.hidden = false; el.scrollTop = 0;
    if (quoi === 'reglages') poserVoile('reglages', function () { poserQuery('reglages', false); }, true);
    if (quoi === 'filtres') this.degager();
    if (parApp) { const b = el.querySelector('.fermer'); if (b) b.focus({ preventScroll: true }); }
  },
  rendre: function () {
    const el = $('#feuilleBas'), y = el.scrollTop;
    el.innerHTML = this.actuelle === 'reglages' ? reglagesHTML() : filtresHTML();
    el.scrollTop = y;
  },
  /* La planche ne doit jamais cacher toute la grille : on remonte la grille au-dessus. */
  degager: function () {
    const g = $('#grille'); if (!g) return;
    const haut = $('.barre-outils').getBoundingClientRect().top;
    if (haut > 60) window.scrollBy(0, haut - 10);
  }
};
