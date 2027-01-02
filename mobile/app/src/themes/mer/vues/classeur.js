/** Le classeur, page après page. */
import { $, $$, clamp, ecrireBool, mvtReduit } from '../outils.js';
import { etat, nbPages, statutPage } from '../donnees.js';
import { bulle } from '../eau.js';
import { majMaree } from '../maree.js';
import { direReste, feuilleDesPages, gabarit, htmlCase } from './vitre.js';
import { finirTour, vagueTourne } from './vague.js';
import { ecrireQuery, remplacerAdresse } from '../adresse.js';

export function prochaineManquante(depuis) {
  for (let k = 1, n = nbPages(); k <= n; k++) {
    const p = (depuis - 1 + k + n) % n + 1;
    if (statutPage(p).status !== 'complete') return p;
  }
  return null;
}

export function ecranClasseur(el, r, calque) {
  const pages = nbPages();
  let feuilleOuverte = false;
  let page = clamp(r.param || 1, 1, pages);
  el.innerHTML = gabarit(page);
  calque.innerHTML = feuilleDesPages();

  KB.caler();
  const vitre = $('#vitre', el), hublot = $('#hublot', el), medaille = $('.perle-medaille', el);
  const feuille = $('#reglages', calque), voile = $('.feuille-voile', calque);

  function majPage(anim) {
    $('#no-page', el).innerHTML = KB.classeur.repere(page);
    $('[data-act="prec"]', el).disabled = page <= 1;
    $('[data-act="suiv"]', el).disabled = page >= pages;
    const st = statutPage(page), comp = st.status === 'complete', marque = comp && etat.marquer;
    hublot.classList.toggle('complete', marque);
    const deja = !medaille.hidden;
    medaille.hidden = !marque;
    if (marque && (!deja || anim)) { const s = medaille.firstChild; medaille.replaceChild(s.cloneNode(true), s); }
    $('#etat-page', el).className = 'pilote__etat' + (marque ? ' est-complete' : '');
    $('#etat-page', el).innerHTML = comp ? (marque ? '<span class="pastille" aria-hidden="true"></span>' : '') + 'page complète' : direReste(st);
    majCarte();
  }

  function majCarte() {
    const sts = [], n = { complete: 0, partielle: 0, vide: 0 };
    for (let p = 1; p <= pages; p++) { const s = statutPage(p); sts.push(s); n[s.status]++; }
    $('#bilan', calque).innerHTML = '<b>' + n.complete + '</b> ' + (n.complete > 1 ? 'complètes' : 'complète') + ' · <b>' + n.partielle + '</b> ' + (n.partielle > 1 ? 'incomplètes' : 'incomplète') + ' · <b>' + n.vide + '</b> ' + (n.vide > 1 ? 'vides' : 'vide');
    $('#carte-pages', calque).innerHTML = sts.map(function (s) { return htmlCase(s, page); }).join('');
  }

  function allerA(p, opts) {
    opts = opts || {};
    p = clamp(p, 1, pages);
    if (p === page) return;
    const dir = p > page ? 1 : -1;
    page = p;
    if (!opts.depuisAdresse) remplacerAdresse('#/classeur/' + p + (feuilleOuverte ? '?reglages=1' : ''));
    KB.effet('page');
    vagueTourne(vitre, page, dir);
    majPage(true);
    majMaree();
  }

  function reglages(ouvrir, maj) {
    if (ouvrir === feuilleOuverte) return;
    feuilleOuverte = ouvrir;
    feuille.classList.toggle('ouvert', ouvrir); voile.classList.toggle('ouvert', ouvrir);
    feuille.inert = !ouvrir;
    document.body.classList.toggle('sans-maree', ouvrir);
    if (maj !== false) ecrireQuery('reglages', ouvrir);
    if (ouvrir) setTimeout(function () { const c = $('.case[aria-current]', feuille); if (c && maj !== false) c.focus({ preventScroll: true }); }, 400);
    else if (maj !== false) $('[data-act="reglages"]', el).focus({ preventScroll: true });
  }

  function luire() {
    $$('.poche--sable, .poche:has(.tirage-manque)', vitre).forEach(function (pc) { pc.classList.remove('luit'); void pc.offsetWidth; pc.classList.add('luit'); });
  }

  function onClick(e) {
    const a = e.target.closest('[data-act], .case');
    if (!a) return;
    if (a.classList.contains('case')) { reglages(false); allerA(+a.dataset.page); return; }
    const act = a.dataset.act;
    if (act === 'prec') allerA(page - 1);
    else if (act === 'suiv') allerA(page + 1);
    else if (act === 'reglages') reglages(true);
    else if (act === 'fermer-reglages') reglages(false);
    else if (act === 'manquante') {
      const p = prochaineManquante(page);
      reglages(false);
      if (!p) { bulle('Plus rien à trouver : le classeur est complet.'); return; }
      if (p === page) { luire(); bulle('Il reste à trouver sur cette page.'); return; }
      allerA(p);
      setTimeout(luire, mvtReduit.matches ? 0 : 800);
      bulle('Plongée vers la page ' + p + '.');
    }
  }
  el.addEventListener('click', onClick);
  calque.addEventListener('click', onClick);
  $('#marquer', calque).addEventListener('change', function (e) {
    etat.marquer = e.target.checked; ecrireBool('mer.marquer', etat.marquer); majPage(true);
  });

  /* Balayage du doigt sur la vitre */
  let g = null;
  hublot.addEventListener('pointerdown', function (e) { g = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  hublot.addEventListener('pointerup', function (e) {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y; g = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      hublot.dataset.glisse = '1'; setTimeout(function () { delete hublot.dataset.glisse; }, 80);
      allerA(page + (dx < 0 ? 1 : -1));
    }
  });
  hublot.addEventListener('pointercancel', function () { g = null; });
  hublot.addEventListener('click', function (e) { if (hublot.dataset.glisse) { e.preventDefault(); e.stopPropagation(); } }, true);
  hublot.addEventListener('dragstart', function (e) { e.preventDefault(); });

  majPage(false);
  if (r.q.get('reglages') === '1') reglages(true, false);

  return {
    maj: function (r2) {
      if (r2.param) allerA(r2.param, { depuisAdresse: true });
      reglages(r2.q.get('reglages') === '1', false);
      return true;
    },
    touche: function (e) {
      if (feuilleOuverte) return false;
      if (e.key === 'ArrowRight') { allerA(page + 1); return true; }
      if (e.key === 'ArrowLeft') { allerA(page - 1); return true; }
      return false;
    },
    echap: function () { if (feuilleOuverte) { reglages(false); return true; } return false; },
    detruire: function () { finirTour(); document.body.classList.remove('sans-maree'); }
  };
}
