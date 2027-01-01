/** La tablette qui se tourne ou se retourne. */
import { $, $$, clamp, easeInOut, easeOut, ic, reduit } from '../outils.js';
import { etat, nbPages, statutPage } from '../donnees.js';
import { sceauHTML } from '../sceau.js';
import { souffle } from '../grains.js';
import { poserQuery, remplacer } from '../adresse.js';
import { htmlNiches, majFolio, majSceau } from './niches.js';

let tour = null;
export function tourner(n, opts) {
  opts = opts || {};
  n = clamp(n, 1, nbPages());
  const ancien = etat.page;
  if (n === ancien || !$('#niches')) return;
  const dir = n > ancien ? 1 : -1;
  if (etat.revers) retourner(false);
  etat.page = n;
  if (!opts.sansAdresse) remplacer('#/classeur/' + n);
  KB.effet('page');
  document.title = 'Classeur, page ' + n + ' · Kibôtos';
  const niches = $('#niches');
  if (tour) { tour.fin(); }
  majFolio();
  if (reduit.matches) { niches.innerHTML = htmlNiches(n); majSceau(false); apres(); return; }
  const vieux = niches.cloneNode(true);
  vieux.removeAttribute('id'); vieux.classList.add('niches-vent'); vieux.setAttribute('aria-hidden', 'true');
  $$('a', vieux).forEach(function (a) { a.removeAttribute('href'); a.setAttribute('tabindex', '-1'); });
  vieux.style.left = niches.offsetLeft + 'px'; vieux.style.top = niches.offsetTop + 'px'; vieux.style.width = niches.offsetWidth + 'px';
  niches.parentNode.appendChild(vieux);
  niches.innerHTML = htmlNiches(n);
  $('#sceau-place').innerHTML = ''; $('#tablette').classList.remove('complete');
  souffle(niches.getBoundingClientRect(), dir);
  const dA = $('#vent-a feDisplacementMap'), dB = $('#vent-b feDisplacementMap');
  vieux.style.filter = 'url(#vent-a)'; niches.style.filter = 'url(#vent-b)';
  const t0 = performance.now(), DUREE = 760;
  let fini = false;
  function masque(el, front, vers, garder) {
    // front : 0 → 1, l'érosion avance depuis le côté d'où vient le vent.
    const a = (front * 140 - 30).toFixed(1), b2 = (front * 140 + 10).toFixed(1);
    const g = garder
      ? 'linear-gradient(' + vers + ', #000 ' + a + '%, transparent ' + b2 + '%)'
      : 'linear-gradient(' + vers + ', transparent ' + a + '%, #000 ' + b2 + '%)';
    el.style.webkitMaskImage = g; el.style.maskImage = g;
  }
  const vers = dir > 0 ? 'to left' : 'to right';
  function pas(now) {
    if (fini) return;
    const t = clamp((now - t0) / DUREE, 0, 1);
    const po = clamp(t / .62, 0, 1), pi = clamp((t - .3) / .7, 0, 1);
    const eo = easeInOut(po), ei = easeOut(pi);
    dA.setAttribute('scale', (eo * 70).toFixed(1));
    vieux.style.transform = 'translateX(' + (-dir * 70 * eo * eo).toFixed(1) + 'px)';
    vieux.style.opacity = (1 - eo).toFixed(3);
    masque(vieux, eo, vers, false);
    dB.setAttribute('scale', ((1 - ei) * 60).toFixed(1));
    niches.style.transform = 'translateX(' + (dir * 46 * (1 - ei)).toFixed(1) + 'px)';
    niches.style.opacity = ei.toFixed(3);
    masque(niches, ei, vers, true);
    if (t < 1) requestAnimationFrame(pas); else tour.fin();
  }
  tour = {
    fin: function () {
      if (fini) return; fini = true;
      vieux.remove();
      ['filter', 'transform', 'opacity', 'maskImage', 'webkitMaskImage'].forEach(function (k) { niches.style[k] = ''; });
      dA.setAttribute('scale', '0'); dB.setAttribute('scale', '0');
      tour = null; majSceau(true); apres();
    }
  };
  requestAnimationFrame(pas);
  function apres() {
    if (opts.reperer) {
      const el = $('#niches [data-i="' + opts.reperer + '"]');
      if (el) { el.classList.add('reperee'); setTimeout(function () { el.classList.remove('reperee'); }, 3600); }
    }
  }
}
export function brancherBalayage(el) {
  let x0 = 0, y0 = 0, actif = false, glisse = false;
  el.addEventListener('pointerdown', function (e) { if (etat.revers) return; actif = true; glisse = false; x0 = e.clientX; y0 = e.clientY; });
  el.addEventListener('pointermove', function (e) { if (actif && Math.abs(e.clientX - x0) > 12) glisse = true; });
  el.addEventListener('pointerup', function (e) {
    if (!actif) return; actif = false;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) tourner(etat.page + (dx < 0 ? 1 : -1));
  });
  el.addEventListener('pointercancel', function () { actif = false; });
  el.addEventListener('click', function (e) { if (glisse) { e.preventDefault(); e.stopPropagation(); glisse = false; } }, true);
}
export function retourner(ouvrir, instant) {
  const t = $('#tablette');
  if (!t) return;
  etat.revers = ouvrir;
  if (ouvrir) $('#revers-face').innerHTML = htmlRevers();
  if (instant) { t.style.transition = 'none'; requestAnimationFrame(function () { requestAnimationFrame(function () { t.style.transition = ''; }); }); }
  t.classList.toggle('retournee', ouvrir);
  $('#avant').setAttribute('aria-hidden', ouvrir ? 'true' : 'false');
  $('#revers-face').setAttribute('aria-hidden', ouvrir ? 'false' : 'true');
  $$('#avant a').forEach(function (a) { a.tabIndex = ouvrir ? -1 : 0; });
  const b = $('[data-action="revers"]');
  if (b) { b.setAttribute('aria-expanded', String(ouvrir)); b.setAttribute('aria-label', ouvrir ? 'Fermer les réglages : remettre la tablette à l’endroit' : 'Réglages : retourner la tablette'); }
  poserQuery('reglages', ouvrir);
  if (ouvrir && !instant) setTimeout(function () { const c = $('#marquer'); if (c) c.focus({ preventScroll: true }); }, 400);
}
export function htmlRevers() {
  const st = []; const n = { complete: 0, partielle: 0, vide: 0 };
  for (let p = 1; p <= nbPages(); p++) { const s = statutPage(p); st.push(s); n[s.statut]++; }
  return '<div class="revers-titre"><h2>Le revers</h2><p>réglages du classeur</p></div>' +
    '<label class="interrupteur"><input type="checkbox" id="marquer" data-action="marquer"' + (etat.marquer ? ' checked' : '') + '>' +
    '<span class="glissiere" aria-hidden="true"></span><span class="interrupteur-txt">Marquer les pages complètes<small>un sceau solaire frappé sur la page</small></span></label>' +
    '<div class="revers-titre" style="margin-top:14px"><h2>Carte des pages</h2></div>' +
    '<p class="legende-pages">' + n.complete + ' complètes · ' + n.partielle + ' incomplètes · ' + n.vide + ' ' + (n.vide > 1 ? 'vides' : 'vide') + '</p>' +
    '<div class="carte-pages">' + st.map(function (s) {
      const lib = { complete: 'complète', partielle: 'incomplète', vide: 'vide' }[s.statut];
      return '<button type="button" class="case ' + s.statut + (s.page === etat.page ? ' ici' : '') + '" data-action="page" data-page="' + s.page + '" aria-label="Page ' + s.page + ' : ' + s.owned + ' sur ' + s.slots + ', ' + lib + '"' + (s.page === etat.page ? ' aria-current="page"' : '') + '>' +
        '<span class="case-jauge" style="height:' + (s.owned / (s.slots || 1) * 100).toFixed(0) + '%"></span>' +
        (s.statut === 'complete' && etat.marquer ? sceauHTML('case-sceau') : '') +
        '<b>' + s.page + '</b><small>' + s.owned + '/' + s.slots + '</small></button>';
    }).join('') + '</div>' +
    '<div class="revers-actions"><button type="button" class="pierre pierre-ombre" data-action="manquante">' + ic('niche') + 'Aller à la prochaine manquante</button></div>';
}
