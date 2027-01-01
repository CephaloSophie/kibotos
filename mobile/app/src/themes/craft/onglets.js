/** Les onglets passent à gauche ou à droite. */
import { $, $$ } from './outils.js';
import { poserQuery, vueNom } from './adresse.js';

/* Tirer un onglet vers l'intérieur de l'écran ouvre le sommaire (le geste signature). */
(function () {
  const nav = $('#onglets');
  let x0 = null, y0 = 0, onglet = null, id = null, tire = false;
  nav.addEventListener('pointerdown', function (e) { const o = e.target.closest('.onglet'); if (!o) return; x0 = e.clientX; y0 = e.clientY; onglet = o; id = e.pointerId; tire = false; });
  nav.addEventListener('pointermove', function (e) {
    if (x0 === null || e.pointerId !== id) return;
    const gauche = document.documentElement.dataset.main === 'gauche';
    const dx = (e.clientX - x0) * (gauche ? -1 : 1), dy = e.clientY - y0;
    if (dx < -6 && Math.abs(dx) > Math.abs(dy)) {
      const d = Math.min(40, -dx);
      onglet.style.transform = 'translateX(' + (gauche ? d : -d) + 'px)';
      tire = d >= 28;
    }
  });
  function fin(e) {
    if (x0 === null || e.pointerId !== id) return;
    onglet.style.transform = '';
    if (tire) {
      onglet.addEventListener('click', function stop(ev) { ev.preventDefault(); ev.stopPropagation(); onglet.removeEventListener('click', stop, true); }, true);
      setTimeout(function () { poserQuery('menu', true); }, 10);
    }
    x0 = null; onglet = null; tire = false;
  }
  nav.addEventListener('pointerup', fin);
  nav.addEventListener('pointercancel', fin);
})();
export function syncOnglets() {
  $$('.onglet[data-sec]').forEach(function (o) {
    // Le classeur ouvert appartient à l'onglet « Classeurs ».
    const ici = vueNom === 'classeur' ? 'classeurs' : vueNom;
    if (o.dataset.sec === ici) o.setAttribute('aria-current', 'page'); else o.removeAttribute('aria-current');
  });
}
