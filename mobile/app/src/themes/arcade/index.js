/** La borne s'allume. */
import { $, $$ } from './outils.js';
import { OBJ, state } from './donnees.js';
import './objectif.js';
import './pixels.js';
import { buildSprite, ic, logoSVG } from './sprites.js';
import './registre.js';
import { renderScreen, route } from './routeur.js';
import './vues/accueil.js';
import { inserer, livre, peindreBarre, peindreRayon, rayon } from './vues/rayon.js';
import './vues/classeur.js';
import { turn } from './vues/tourner.js';
import { refreshCheats } from './vues/cartes.js';
import './vues/carte.js';
import './vues/ajout.js';
import { syncOverlays } from './calques.js';
import { activateTile, selectTile } from './menu.js';
import { back, btnA, dpad, insertCoin } from './console.js';
import './toast.js';
import { ACT } from './actions.js';
import { cur, fermerPuis, go, hashOf, replace } from './adresse.js';
import { layer, screen, trouverPieces } from './pieces.js';

/** L'objectif ou un tirage a changé (feuille du noyau) : l'écran se redit sur place, sans entrée d'historique. */
function redessiner(e) {
  if (cur.name === 'ajout') return; // rien n'y dépend de l'objectif, et la saisie en cours se perdrait
  if (cur.name === 'classeur') {
    cur.page = e.page;
    cur.key = 'classeur/' + e.page;
    history.replaceState(history.state, '', hashOf(cur, cur.q));
  }
  const y = screen.scrollTop;
  renderScreen(cur, null);
  screen.scrollTop = y;
  syncOverlays(cur);
}

function boot() {
  buildSprite();
  trouverPieces();
  $('#logo').innerHTML = logoSVG();
  $$('.dp').forEach(function (b) {
    b.innerHTML = ic({ up: 'haut', down: 'bas', left: 'gauche', right: 'droite' }[b.dataset.dir]);
    b.addEventListener('click', function () { dpad(b.dataset.dir); });
  });
  $('#btnA').addEventListener('click', btnA);
  $('#btnB').addEventListener('click', back);
  $('#coin').addEventListener('click', insertCoin);
  $('#coin').addEventListener('animationend', function () { $('#coin').classList.remove('drop'); });

  // Avant le noyau (qui écoute le document) : ouvrir un classeur commence par l'insérer dans la console.
  window.addEventListener('click', function (e) {
    const b = e.target.closest && e.target.closest('.cart, #coOuvrir');
    if (!b) return;
    const c = livre((b.closest('.livre') || $('.livre.est-centre')).dataset.kbLivre), el = b.closest('.livre');
    if (el && !rayon.estCentre(el)) return; // le noyau l'amène d'abord au centre
    e.preventDefault();
    e.stopPropagation();
    inserer(c);
  }, true);

  document.addEventListener('click', function (e) {
    const a = e.target.closest('a[href^="#/"]');
    if (a) {
      e.preventDefault();
      if (a.hasAttribute('data-replace')) replace(a.getAttribute('href')); else go(a.getAttribute('href'));
      return;
    }
    const t = e.target.closest('[data-act],[data-go],[data-vue],[data-page],[data-tile]');
    if (!t) return;
    if (t.dataset.tile) { activateTile(t); return; }
    if (t.dataset.vue) { state.filters.vue = t.dataset.vue; refreshCheats(); return; }
    if (t.dataset.page) {
      const p = Number(t.dataset.page);
      fermerPuis('reglages', function () { turn(0, p); });
      return;
    }
    if (t.dataset.go) { go(t.dataset.go); return; }
    if (ACT[t.dataset.act]) ACT[t.dataset.act](t, e);
  });

  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented) return; // les flèches dans le rayon : le noyau vient de s'en charger
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    if (map[e.key] && !typing) {
      // Dans la page, ↑ ↓ font défiler normalement ; dans le menu et le classeur, ils pilotent.
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && cur.q.menu !== '1' && cur.name !== 'classeur') return;
      e.preventDefault();
      dpad(map[e.key]);
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); back(); return; }
    if (cur.q.menu === '1' && (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.menu')) {
      e.preventDefault();
      activateTile(e.target.closest('[data-tile]') || $('.menu .sel'));
    }
  });

  layer.addEventListener('focusin', function (e) {
    const t = e.target.closest && e.target.closest('.menu [data-tile]');
    if (t && !t.classList.contains('sel')) selectTile(t.dataset.tile);
  });
  OBJ.quandChange(redessiner);
  KB.bibliotheque.quandChange(function (cle, oui) {
    const el = $('[data-kb-livre="' + cle + '"]');
    if (!el) return;
    el.classList.toggle('favori', oui);
    $('.cart', el).setAttribute('aria-label', KB.libelleClasseur(livre(cle)));
    peindreBarre();
    // Le rayon ne se retrie pas sous le doigt ; mais sans cœur, la cartouche quitte « Favoris ».
    if (KB.bibliotheque.etat().filtre === 'favoris') peindreRayon();
  });
  window.addEventListener('popstate', route);
  window.addEventListener('hashchange', route);
  if (!history.state) history.replaceState({ d: 0 }, '', location.hash || '#/accueil');
  route();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
