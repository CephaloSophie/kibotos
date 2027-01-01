/** Le menu : un cadran solaire. */
import { $, $$, ROMAINS, clamp, easeOut, esc, ic, mod, reduit } from './outils.js';
import { etat } from './donnees.js';
import { HEURES, N_H, PAS } from './heures.js';
import { poserQuery, suivreAdresse } from './adresse.js';

export const cad = { ouvert: false, p: 0, rot: 0, raf: 0, rotRaf: 0, drag: null, heure: 0 };
export const elCadran = $('#cadran'), elPlateau = $('#plateau'), elSvg = $('#cadran-svg'), elHeures = $('#heures'), elVoile = $('#voile'), elLecture = $('#lecture');
export function construireCadran() {
  let s = '<defs>' +
    '<radialGradient id="pl-fond" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FCF8F0"/><stop offset=".6" stop-color="#F5EBDA"/><stop offset=".9" stop-color="#EBDBC0"/><stop offset="1" stop-color="#E0CAA6"/></radialGradient>' +
    '<linearGradient id="ombre-style" x1="0" y1="0" x2="0" y2="-70" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1E2759" stop-opacity=".96"/><stop offset="1" stop-color="#1E2759" stop-opacity=".84"/></linearGradient>' +
    '<filter id="penombre" x="-60%" y="-30%" width="220%" height="160%"><feGaussianBlur stdDeviation=".45"/></filter></defs>' +
    '<circle class="disque" r="99.5" fill="#DCC49E"/>' +
    '<circle r="91.5" fill="url(#pl-fond)" pointer-events="none"/>' +
    '<g id="plateau-rot" pointer-events="none">';
  for (let t = 0; t < 72; t++) {
    const a = t * 5 * Math.PI / 180;
    s += '<line x1="' + (Math.cos(a) * 93.5).toFixed(2) + '" y1="' + (-Math.sin(a) * 93.5).toFixed(2) + '" x2="' + (Math.cos(a) * 98).toFixed(2) + '" y2="' + (-Math.sin(a) * 98).toFixed(2) + '" stroke="#B39470" stroke-width="1" vector-effect="non-scaling-stroke"/>';
  }
  for (let i = 0; i < N_H; i++) {
    const b = (90 - PAS * i - PAS / 2) * Math.PI / 180, c = (90 - PAS * i) * Math.PI / 180;
    s += '<line x1="' + (Math.cos(b) * 24).toFixed(2) + '" y1="' + (-Math.sin(b) * 24).toFixed(2) + '" x2="' + (Math.cos(b) * 91).toFixed(2) + '" y2="' + (-Math.sin(b) * 91).toFixed(2) + '" stroke="#CDB38C" stroke-width="1" vector-effect="non-scaling-stroke"/>';
    s += '<g class="cad-detail" transform="translate(' + (Math.cos(c) * 47).toFixed(2) + ' ' + (-Math.sin(c) * 47).toFixed(2) + ') rotate(' + (PAS * i) + ')"><text text-anchor="middle" dominant-baseline="central" font-family="Instrument Serif, serif" font-size="8.5" fill="#7A5F48">' + ROMAINS[i] + '</text></g>';
  }
  s += '</g>' +
    '<circle r="91.5" fill="none" stroke="#B39470" stroke-width="1.2" vector-effect="non-scaling-stroke" pointer-events="none"/>' +
    '<circle r="36" fill="none" stroke="#D3BC98" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none" class="cad-detail"/>' +
    '<g id="ombre" filter="url(#penombre)" pointer-events="none"><path d="M-6.5 -10 L6.5 -10 L2 -60 L-2 -60 Z" fill="url(#ombre-style)"/><circle cx="0" cy="-78" r="19.5" fill="#1E2759" fill-opacity=".93"/></g>';
  elSvg.innerHTML = s;
  elHeures.innerHTML = HEURES.map(function (h, i) {
    return '<span class="heure" data-h="' + i + '" aria-hidden="true">' + ic(h.ic) + '<span class="heure-nom">' + esc(h.court) + '</span></span>';
  }).join('');
  // Le cadran ne montre que la moitié de ses heures : les bornes les nomment toutes.
  const bornes = $('#bornes');
  bornes.innerHTML = HEURES.map(function (h, i) {
    return '<button type="button" class="borne" data-h="' + i + '">' + ic(h.ic) + '<span>' + esc(h.nom) + '</span></button>';
  }).join('');
  bornes.addEventListener('click', function (e) {
    const b = e.target.closest('.borne');
    if (b) choisirHeure(+b.dataset.h);
  });
}
function geo() {
  const e = easeOut(cad.p), vw = window.innerWidth, vh = window.innerHeight;
  const Ro = Math.min(vw / 2 - 10, 205, (vh - 300) * .6);
  return { R: 84 + (Ro - 84) * e, cy: 30 + 16 * e, sun: 58 + 16 * e };
}
export function heureMidi() { return mod(Math.round(cad.rot / PAS), N_H); }
export function placer() {
  const g = geo();
  elCadran.style.setProperty('--R', g.R.toFixed(2));
  elCadran.style.setProperty('--cy', g.cy.toFixed(1) + 'px');
  elCadran.style.setProperty('--sun', g.sun.toFixed(1) + 'px');
  elLecture.style.setProperty('--lecture-bas', (g.cy + g.R + 26).toFixed(0) + 'px');
  $('#plateau-rot').setAttribute('transform', 'rotate(' + (-cad.rot).toFixed(2) + ')');
  const det = clamp((cad.p - .45) / .45, 0, 1);
  $$('.cad-detail', elSvg).forEach(function (x) { x.style.opacity = det; });
  const rl = .78 * g.R, midi = heureMidi(), nomOp = clamp((cad.p - .55) / .4, 0, 1);
  $$('.heure', elHeures).forEach(function (el, i) {
    const th = (90 - PAS * i + cad.rot) * Math.PI / 180, sn = Math.sin(th);
    const x = g.R + rl * Math.cos(th), y = g.R - rl * sn;
    const op = clamp((sn - .14) / .24, 0, 1);
    el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
    el.style.opacity = op.toFixed(3);
    el.style.visibility = op < .05 ? 'hidden' : 'visible';
    el.classList.toggle('midi', i === midi);
    const n = el.lastChild; n.style.opacity = nomOp;
    const actif = cad.ouvert && op > .5;
    if (actif) { el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', HEURES[i].nom + (i === midi ? ' (sous l’ombre)' : '')); el.removeAttribute('aria-hidden'); }
    else { el.removeAttribute('role'); el.removeAttribute('tabindex'); el.removeAttribute('aria-label'); el.setAttribute('aria-hidden', 'true'); }
  });
  if (cad.ouvert) majLecture();
}
function majLecture() {
  const h = HEURES[heureMidi()];
  $('#lecture-num').textContent = ROMAINS[heureMidi()];
  $$('.borne', elLecture).forEach(function (b, i) { b.setAttribute('aria-current', String(i === heureMidi())); });
  $('#lecture-nom').textContent = h.nom;
  $('#lecture-desc').textContent = h.desc;
}
function animerP(cible, duree, fin) {
  cancelAnimationFrame(cad.raf);
  const de = cad.p, t0 = performance.now();
  if (reduit.matches || !duree) { cad.p = cible; placer(); if (fin) fin(); return; }
  (function pas(now) {
    const t = clamp((now - t0) / duree, 0, 1);
    cad.p = de + (cible - de) * t;
    placer();
    if (t < 1) cad.raf = requestAnimationFrame(pas); else if (fin) fin();
  })(t0);
}
export function animerRot(cible, duree, fin) {
  cancelAnimationFrame(cad.rotRaf);
  const de = cad.rot, t0 = performance.now();
  if (reduit.matches || !duree || Math.abs(cible - de) < .01) { cad.rot = cible; placer(); if (fin) fin(); return; }
  (function pas(now) {
    const t = clamp((now - t0) / duree, 0, 1);
    cad.rot = de + (cible - de) * easeOut(t);
    placer();
    if (t < 1) cad.rotRaf = requestAnimationFrame(pas); else if (fin) fin();
  })(t0);
}
function rotVers(i) {
  // le chemin le plus court pour amener l'heure i sous l'ombre
  const k = Math.round(cad.rot / PAS);
  let d = mod(i - k, N_H);
  if (d > N_H / 2) d -= N_H;
  return (k + d) * PAS;
}
export function allerHeureCadran(i) {
  cad.heure = i;
  if (cad.drag) return;
  animerRot(rotVers(i), elCadran.dataset.pret ? 650 : 0);
  elCadran.dataset.pret = '1';
}
export function ouvrirCadran(instant, auClavier) {
  if (cad.ouvert) return;
  cad.ouvert = true;
  elCadran.classList.add('ouvert'); elVoile.classList.add('ouvert'); elLecture.classList.add('ouvert');
  document.documentElement.classList.add('cadran-ouvert');
  elLecture.setAttribute('aria-hidden', 'false');
  document.documentElement.classList.add('fige');
  elPlateau.setAttribute('aria-expanded', 'true');
  elPlateau.setAttribute('aria-label', 'Cadran : tournez pour choisir une heure, Entrée pour y aller');
  poserQuery('menu', true);
  animerP(1, instant ? 0 : 560);
  if (auClavier) setTimeout(function () { elPlateau.focus({ preventScroll: true }); }, 60);
}
export function fermerCadran(silencieux) {
  if (!cad.ouvert) return;
  cad.ouvert = false;
  elCadran.classList.remove('ouvert'); elVoile.classList.remove('ouvert'); elLecture.classList.remove('ouvert');
  document.documentElement.classList.remove('cadran-ouvert');
  elLecture.setAttribute('aria-hidden', 'true');
  if (!$('.strates.ouverte')) document.documentElement.classList.remove('fige');
  elPlateau.setAttribute('aria-expanded', 'false');
  elPlateau.setAttribute('aria-label', 'Ouvrir le cadran (menu)');
  if (!silencieux) poserQuery('menu', false);
  animerP(0, 420);
  animerRot(rotVers(cad.heure), 500);
}
export function choisirHeure(i) {
  const h = HEURES[i];
  animerRot(rotVers(i), 260, function () {
    if (h.kb) {
      fermerCadran(true);
      KB.aller(h.kb);
      return;
    }
    fermerCadran(true);
    if (h.id === 'cartes') { etat.f.voir = 'toutes'; etat.f.liste = ''; }
    const cible = h.href;
    if (location.hash === cible) suivreAdresse(); else location.hash = cible;
  });
}
