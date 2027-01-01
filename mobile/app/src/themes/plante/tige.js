/** Le menu : la tige pousse et se referme. */
import { $, $$ } from './outils.js';
import { etat } from './donnees.js';
import { NOEUDS, app, bourgeon, plante, tige, tronc } from './page.js';
import { majParam } from './adresse.js';

export let longueurTronc = 0, fermeture = null;

export function disposerTige() {
  const W = plante.clientWidth, H = plante.clientHeight;
  const cx = W / 2;
  const y1 = H - NOEUDS[1], y2 = H - NOEUDS[2], yf = H - NOEUDS.f;
  $('#tige-svg').setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  const d = 'M' + cx + ' ' + H +
    'C' + (cx + 9) + ' ' + (H - 34) + ' ' + (cx - 10) + ' ' + (y1 + 26) + ' ' + cx + ' ' + y1 +
    'S' + (cx + 11) + ' ' + (y2 + 30) + ' ' + cx + ' ' + y2 +
    'S' + (cx - 9) + ' ' + (yf + 44) + ' ' + cx + ' ' + (yf + 8);
  tronc.setAttribute('d', d);
  $$('.petiole', plante).forEach(function (p) { p.remove(); });
  const svg = $('#tige-svg');
  [[y1, -1], [y1, 1], [y2, -1], [y2, 1]].forEach(function (n, i) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('class', 'petiole');
    p.setAttribute('data-n', i < 2 ? 1 : 2);
    p.setAttribute('d', 'M' + cx + ' ' + n[0] + 'Q' + (cx + n[1] * 6) + ' ' + (n[0] - 6) + ' ' + (cx + n[1] * 14) + ' ' + (n[0] - 3));
    svg.appendChild(p);
  });
  longueurTronc = tronc.getTotalLength();
  tronc.style.strokeDasharray = longueurTronc;
  $$('.feuille', plante).forEach(function (f) {
    const n = NOEUDS[f.dataset.noeud];
    f.style.bottom = (n - 33) + 'px';
    f.style.setProperty('--d', (0.08 + n / NOEUDS.f * 0.42).toFixed(2) + 's');
  });
  const fleur = $('.fleur', plante);
  fleur.style.bottom = (NOEUDS.f - 46) + 'px';
  fleur.style.setProperty('--trajet', (NOEUDS.f - 20) + 'px');
  // racines : un pivot, puis une radicelle vers chaque étiquette
  const rac = $('#racines'), rs = $('#racines-svg');
  const R = rac.getBoundingClientRect();
  const rcx = R.width / 2;
  let chemins = '<path class="pivot" d="M' + rcx + ' 0C' + (rcx + 4) + ' 40 ' + (rcx - 5) + ' 90 ' + rcx + ' ' + (R.height - 20) + '"/>';
  $$('.racine', rac).forEach(function (b, i) {
    const r = b.getBoundingClientRect();
    const y = r.top - R.top + r.height / 2;
    const gauche = i % 2 === 0;
    const x = gauche ? r.right - R.left + 2 : r.left - R.left - 2;
    const xm = (x + rcx) / 2;
    chemins += '<path d="M' + rcx + ' ' + (y - 16) + 'C' + xm + ' ' + (y - 14) + ' ' + xm + ' ' + (y + 2) + ' ' + x + ' ' + y + '"/>';
  });
  rs.setAttribute('viewBox', '0 0 ' + R.width + ' ' + R.height);
  rs.innerHTML = chemins;
}

export function tigeOuverte() { return tige.classList.contains('ouverte'); }

export function ouvrirTige(depuisAdresse) {
  clearTimeout(fermeture);
  tige.classList.remove('ferme-vite', 'suivi');
  tige.classList.add('visible');
  app.classList.add('tige-ouverte');
  document.body.classList.add('fige');
  bourgeon.setAttribute('aria-expanded', 'true');
  marquerCourante();
  disposerTige();
  const fleur = $('.fleur', plante);
  fleur.style.transform = '';
  tronc.style.strokeDashoffset = longueurTronc;
  void tronc.getBoundingClientRect();
  requestAnimationFrame(function () {
    tige.classList.add('ouverte');
    tronc.style.strokeDashoffset = 0;
    $$('.feuille, .petiole', plante).forEach(function (f) { f.classList.add(f.classList.contains('petiole') ? 'vu' : 'deplie'); });
  });
  if (!depuisAdresse) majParam('menu', true);
  if (!depuisAdresse) setTimeout(function () { const c = $('.feuille[aria-current="page"]', plante) || $('.fleur', plante); if (tigeOuverte()) c.focus({ preventScroll: true }); }, 380);
}

export function fermerTige(instantane) {
  if (!tige.classList.contains('visible')) return;
  tige.classList.add('ferme-vite');
  tige.classList.remove('ouverte', 'eclose', 'suivi');
  tronc.style.strokeDashoffset = longueurTronc;
  const fleur = $('.fleur', plante); fleur.style.transform = '';
  $$('.feuille', plante).forEach(function (f) { f.classList.remove('deplie', 'visee'); });
  $$('.petiole', plante).forEach(function (f) { f.classList.remove('vu'); });
  $('.fleur', plante).classList.remove('visee');
  app.classList.remove('tige-ouverte');
  bourgeon.setAttribute('aria-expanded', 'false');
  if (!$('.volet')) document.body.classList.remove('fige');
  majParam('menu', false);
  clearTimeout(fermeture);
  if (instantane) tige.classList.remove('visible');
  else fermeture = setTimeout(function () { tige.classList.remove('visible'); }, 260);
}

export function marquerCourante() {
  $$('.feuille', plante).forEach(function (f) {
    // Le classeur ouvert appartient à la feuille « Mes classeurs ».
    const ici = etat.route === 'classeur' ? 'classeurs' : etat.route;
    if (f.dataset.cible === ici) f.setAttribute('aria-current', 'page'); else f.removeAttribute('aria-current');
  });
}
