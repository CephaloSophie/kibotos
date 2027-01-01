/** Le menu : la marée monte. */
import { $, $$, clamp, ico } from './outils.js';
import { etat } from './donnees.js';
import { lieuTexte } from './lieux.js';
import { ecrireQuery } from './adresse.js';

const DEST = [
  { nom: 'accueil', label: 'Accueil', ico: 'i-surface', href: function () { return '#/accueil'; } },
  { nom: 'series', label: 'Mes séries', ico: 'i-recif', href: function () { return '#/series'; } },
  { nom: 'cartes', label: 'Mes cartes', ico: 'i-cartes', href: function () { return '#/cartes'; } },
  { nom: 'classeurs', label: 'Mes classeurs', ico: 'i-hublot', href: function () { return '#/classeurs'; } }
];
// Doublons et favoris sont des filtres de « Mes cartes » ; échanges et historique vivent sur la fiche et dans « Mes cartes ».
const LARGE = [['verifier', 'Vérifier une carte', 'i-verifier'], ['carnet', 'Carnet d’échange', 'i-echanges'], ['catalogue', 'Catalogue des séries', 'i-catalogue'], ['reglages', 'Réglages', 'i-gouvernail']];
export const nav = $('#maree'), haute = $('#maree-haute'), basse = $('#maree-basse'), poignee = $('#poignee');
export let mareeOuverte = false, mareeTimer;

export function construireMaree() {
  $('#fonds').innerHTML = DEST.map(function (d, i) {
    return '<li class="fond" style="--i:' + i + ';--d:' + (i + 3) + '"><a href="' + d.href() + '" data-dest="' + d.nom + '">' +
      '<span class="fond__bulle">' + ico(d.ico) + '</span>' +
      '<span class="fond__txt"><strong>' + d.label + '</strong><small>' + lieuTexte(d.nom) + '</small></span></a></li>';
  }).join('');
  $('#large').innerHTML = LARGE.map(function (l, i) {
    return '<li style="--d:' + (i + 8) + '"><button type="button" data-large="' + l[0] + '">' +
      '<span class="large__bulle">' + ico(l[2]) + '</span><span class="large__txt">' + l[1] + '</span></button></li>';
  }).join('');
  $$('[data-flotte]', haute).forEach(function (el, i) { el.style.setProperty('--d', i < 2 ? i : i === 2 ? 2 : 7); });
}

export function majMaree() {
  const nom = etat.route ? etat.route.nom : 'accueil';
  const ici = nom === 'carte' ? 'cartes' : nom === 'classeur' ? 'classeurs' : nom;
  $$('#fonds a').forEach(function (a) {
    const d = DEST.find(function (x) { return x.nom === a.dataset.dest; });
    a.setAttribute('href', d.href());
    const cur = d.nom === ici;
    if (cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    const tag = $('.fond__ici', a);
    if (cur && !tag) a.insertAdjacentHTML('beforeend', '<span class="fond__ici">vous êtes ici</span>');
    if (!cur && tag) tag.remove();
  });
  $('#poignee-ici').textContent = 'Menu · ici : ' + lieuTexte(nom);
}

export function ouvrirMaree(ouvrir, opts) {
  opts = opts || {};
  if (ouvrir === mareeOuverte && !opts.force) return;
  mareeOuverte = ouvrir;
  clearTimeout(mareeTimer);
  majMaree();
  if (ouvrir) {
    haute.hidden = false;
    haute.inert = false;
    void haute.offsetHeight;
    nav.classList.add('haute');
    if (opts.focus) setTimeout(function () { $('.bouee-tete', haute).focus({ preventScroll: true }); }, 350);
  } else {
    nav.classList.remove('haute');
    haute.inert = true;
    mareeTimer = setTimeout(function () { if (!mareeOuverte) haute.hidden = true; }, 720);
    if (opts.focus) poignee.focus({ preventScroll: true });
  }
  poignee.setAttribute('aria-expanded', String(ouvrir));
  if (opts.maj !== false) ecrireQuery('menu', ouvrir);
}

/* Tirer la vague : la marée suit le pouce. */
export function geste() {
  let d = null;
  basse.addEventListener('pointerdown', function (e) {
    if (e.target.closest('.bouee') || mareeOuverte) return;
    d = { y: e.clientY, t: performance.now(), tire: false, h: 0, id: e.pointerId };
  });
  basse.addEventListener('pointermove', function (e) {
    if (!d || e.pointerId !== d.id) return;
    const dy = d.y - e.clientY;
    if (!d.tire && dy > 8) {
      d.tire = true;
      try { basse.setPointerCapture(e.pointerId); } catch (er) { /* rien */ }
      haute.hidden = false; haute.inert = false;
      majMaree();
      nav.classList.add('tire', 'haute');
      d.h = haute.offsetHeight + 60;
    }
    if (d.tire) {
      const p = clamp(dy * 1.4, 0, d.h);
      haute.style.transform = 'translateY(' + (d.h - p) + 'px)';
      $('.maree__voile').style.opacity = String(p / d.h);
    }
  });
  function fin(e) {
    if (!d) return;
    const dd = d; d = null;
    if (!dd.tire) return;
    const dy = dd.y - e.clientY, v = dy / Math.max(1, performance.now() - dd.t);
    nav.classList.remove('tire');
    haute.style.transform = '';
    $('.maree__voile').style.opacity = '';
    basse.dataset.glisse = '1';
    setTimeout(function () { delete basse.dataset.glisse; }, 60);
    const ouvrir = dy * 1.4 > dd.h * 0.24 || v > 0.45;
    mareeOuverte = !ouvrir;
    ouvrirMaree(ouvrir, { force: true });
  }
  basse.addEventListener('pointerup', fin);
  basse.addEventListener('pointercancel', fin);

  /* À marée haute, on la redescend en tirant la crête vers le bas. */
  let b = null;
  const tete = $('.maree__tete', haute), crete = $('.maree__crete', haute);
  [tete, crete].forEach(function (zone) {
    zone.style.touchAction = 'none';
    zone.addEventListener('pointerdown', function (e) { if (!mareeOuverte) return; b = { y: e.clientY, tire: false, id: e.pointerId }; });
  });
  window.addEventListener('pointermove', function (e) {
    if (!b || e.pointerId !== b.id) return;
    const dy = e.clientY - b.y;
    if (!b.tire && dy > 8) { b.tire = true; nav.classList.add('tire'); }
    if (b.tire) haute.style.setProperty('--tire', Math.max(0, dy) + 'px');
  });
  window.addEventListener('pointerup', function (e) {
    if (!b) return;
    const bb = b; b = null;
    if (!bb.tire) return;
    nav.classList.remove('tire');
    haute.style.removeProperty('--tire');
    haute.dataset.glisse = '1';
    setTimeout(function () { delete haute.dataset.glisse; }, 60);
    if (e.clientY - bb.y > 80) ouvrirMaree(false);
  });
  haute.addEventListener('click', function (e) { if (haute.dataset.glisse) { e.preventDefault(); e.stopPropagation(); } }, true);
}
poignee.addEventListener('click', function () { if (basse.dataset.glisse) return; ouvrirMaree(!mareeOuverte, { focus: true }); });
nav.addEventListener('click', function (e) {
  const a = e.target.closest('[data-action="maree-basse"]');
  if (a) { ouvrirMaree(false, { focus: a.tagName === 'BUTTON' }); return; }
  const l = e.target.closest('[data-large]');
  if (l) { ouvrirMaree(false); grandLarge(l.dataset.large); return; }
  const lien = e.target.closest('a[href^="#/"]');
  if (lien && mareeOuverte) {
    const vers = lien.getAttribute('href');
    if (location.hash.split('?')[0] === vers) { e.preventDefault(); ouvrirMaree(false); }
    else { mareeOuverte = false; nav.classList.remove('haute'); haute.inert = true; poignee.setAttribute('aria-expanded', 'false'); mareeTimer = setTimeout(function () { if (!mareeOuverte) haute.hidden = true; }, 720); }
  }
});
/* Les entrées du grand large : le catalogue et les Réglages, tenus par le noyau. */
function grandLarge(cle) { KB.aller(cle); }
