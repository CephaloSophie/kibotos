/** Glisser du bourgeon vers une feuille. */
import { $, $$ } from './outils.js';
import { NOEUDS, app, bourgeon, plante, tige, tronc } from './page.js';
import { disposerTige, fermerTige, fermeture, longueurTronc, marquerCourante, ouvrirTige, tigeOuverte } from './tige.js';
import { naviguer } from './routeur.js';

/* Le geste signature : presser le bourgeon et glisser vers le haut. La tige suit le pouce,
   les feuilles se déploient à son passage ; relâcher sur une feuille y mène. */
let geste = null, gesteVientDeFinir = false;
bourgeon.addEventListener('pointerdown', function (e) {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  geste = { id: e.pointerId, y0: e.clientY, suivi: false, cible: null, g: 0 };
  try { bourgeon.setPointerCapture(e.pointerId); } catch (err) { /* rien */ }
});
bourgeon.addEventListener('pointermove', function (e) {
  if (!geste || e.pointerId !== geste.id) return;
  const dy = geste.y0 - e.clientY;
  if (!geste.suivi) {
    if (dy < 14) return;
    geste.suivi = true;
    clearTimeout(fermeture);
    tige.classList.remove('ferme-vite', 'ouverte');
    tige.classList.add('visible', 'suivi');
    app.classList.add('tige-ouverte');
    document.body.classList.add('fige');
    marquerCourante();
    disposerTige();
    tronc.style.strokeDashoffset = longueurTronc;
  }
  suivre(e.clientX, e.clientY, dy);
});
function suivre(x, y, dy) {
  const g = Math.max(0, Math.min(1, dy / (NOEUDS.f - 30)));
  geste.g = g;
  tronc.style.strokeDashoffset = longueurTronc * (1 - g);
  const fleur = $('.fleur', plante);
  fleur.style.transform = 'translateY(' + ((1 - g) * (NOEUDS.f - 20)).toFixed(1) + 'px) scale(' + (0.62 + 0.38 * g).toFixed(3) + ')';
  tige.classList.toggle('eclose', g > 0.96);
  $$('.feuille', plante).forEach(function (f) { f.classList.toggle('deplie', dy >= NOEUDS[f.dataset.noeud] - 26); });
  $$('.petiole', plante).forEach(function (p) { p.classList.toggle('vu', dy >= NOEUDS[p.dataset.n] - 26); });
  let meilleur = null, dmin = 64;
  $$('.feuille.deplie', plante).concat(g > 0.96 ? [$('.fleur', plante)] : []).forEach(function (el) {
    const r = el.getBoundingClientRect();
    const dx = Math.max(r.left - x, 0, x - r.right), dyy = Math.max(r.top - y, 0, y - r.bottom);
    const d = Math.hypot(dx, dyy);
    if (d < dmin) { dmin = d; meilleur = el; }
  });
  $$('.visee', plante).forEach(function (el) { if (el !== meilleur) el.classList.remove('visee'); });
  if (meilleur) meilleur.classList.add('visee');
  geste.cible = meilleur;
}
function finirGeste(annule) {
  const g = geste; geste = null;
  if (!g || !g.suivi) return;
  gesteVientDeFinir = true;
  setTimeout(function () { gesteVientDeFinir = false; }, 400);
  tige.classList.remove('suivi');
  if (!annule && g.cible) {
    const href = g.cible.getAttribute('href');
    g.cible.classList.remove('visee');
    fermerTige();
    naviguer(href);
  } else if (!annule && g.g > 0.5) {
    ouvrirTige();
  } else {
    fermerTige();
  }
}
bourgeon.addEventListener('pointerup', function () { finirGeste(false); });
bourgeon.addEventListener('pointercancel', function () { finirGeste(true); });
bourgeon.addEventListener('click', function () {
  if (gesteVientDeFinir) return;
  if (tigeOuverte()) fermerTige(); else ouvrirTige();
});

plante.addEventListener('click', function (e) {
  const a = e.target.closest('a.feuille, a.fleur');
  if (!a) return;
  e.preventDefault();
  fermerTige();
  naviguer(a.getAttribute('href'));
});
$('#racines').addEventListener('click', function (e) {
  const b = e.target.closest('[data-racine]');
  if (!b) return;
  fermerTige();
  KB.aller(b.dataset.racine);
});

window.addEventListener('resize', function () { if (tige.classList.contains('visible')) disposerTige(); });
