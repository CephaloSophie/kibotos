/** Balayer la fiche d'une carte : à gauche la suivante, à droite la précédente. */
import { feuilleOuverte } from './feuille.js';
import { estFiche } from './parcours.js';
import { lecteurModule } from './lecteur.js';

/* Balayer la fiche d'une carte : à gauche la suivante, à droite la précédente.
   Un seul geste pour les sept thèmes. Il touche le bouton du thème
   ([data-kb-carte="suivante|precedente"]) : son animation et sa façon de tenir
   l'historique restent les siennes. Événements tactiles plutôt que pointeurs : le
   navigateur annule un pointeur dès qu'il croit à un défilement. */
(function () {
  let depart = null;
  function defilantEnLargeur(x) {
    for (; x && x !== document.body; x = x.parentElement) {
      if (x.scrollWidth > x.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(x).overflowX)) return true;
    }
    return false;
  }
  function dialogueOuvert() {
    // Les thèmes gardent menus et feuilles dans la page, cachés : seuls comptent ceux qu'on voit.
    return [].some.call(document.querySelectorAll('[role="dialog"], [aria-modal="true"]'), function (d) {
      if (d.checkVisibility) return d.checkVisibility({ visibilityProperty: true, opacityProperty: true });
      const st = getComputedStyle(d);
      return d.getClientRects().length > 0 && st.visibility !== 'hidden' && st.opacity !== '0';
    });
  }
  document.addEventListener('touchstart', function (e) {
    depart = null;
    if (e.touches.length !== 1 || !estFiche(location.hash) || feuilleOuverte) return;
    const t = e.target;
    if (!t || !t.closest || t.closest('#kb-systeme, input, textarea, select, [contenteditable], [data-kb-sans-balayage]')) return;
    if (defilantEnLargeur(t) || dialogueOuvert()) return;
    depart = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), hash: location.hash };
  }, { passive: true });
  // Dès que le geste part à l'horizontale, il est à nous : ni défilement, ni « page
  // précédente » du navigateur (Chrome le fait même avec overscroll-behavior).
  document.addEventListener('touchmove', function (e) {
    if (!depart || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - depart.x, dy = e.touches[0].clientY - depart.y;
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2 && e.cancelable) e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchcancel', function () { depart = null; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    const d = depart; depart = null;
    if (!d || d.hash !== location.hash || Date.now() - d.t > 900) return;
    const p = e.changedTouches[0], dx = p.clientX - d.x, dy = p.clientY - d.y;
    // Seul un geste franchement horizontal change de carte : le reste fait défiler la fiche.
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    if (lecteurModule && lecteurModule.actif()) return;
    const b = document.querySelector('[data-kb-carte="' + (dx < 0 ? 'suivante' : 'precedente') + '"]');
    if (b) b.click();
  }, { passive: true });
})();
