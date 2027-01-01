/** L'adresse dit l'écran ; l'écran se dessine, puis s'anime. */
import { $, reduced } from './outils.js';
import { state } from './donnees.js';
import { MOUNT, VIEWS } from './registre.js';
import { syncOverlays } from './calques.js';
import { syncPanel } from './panneau.js';
import { brancherRouteur, cur, parse, poserEcran } from './adresse.js';
import { screen } from './pieces.js';

export function route() {
  let r = parse();
  if (!r) { history.replaceState(history.state, '', '#/accueil'); r = parse(); }
  const key = r.name + '/' + (r.page || r.card || '');
  const changed = !cur || cur.key !== key;
  r.key = key;
  const prev = cur;
  poserEcran(r);
  if (r.name === 'cartes' && changed) {
    // Arriver par « Doublons » ou « Favoris » repart d'une recherche vide : sinon la vue semble fausse.
    if (r.q.vue || r.q.fav !== undefined) state.filters.q = '';
    if (r.q.vue) state.filters.vue = r.q.vue;
    if (r.q.fav !== undefined) state.filters.fav = r.q.fav;
  }
  if (changed) renderScreen(r, prev);
  syncOverlays(r);
  syncPanel();
}

export function renderScreen(r, prev) {
  screen.className = 'screen is-' + r.name;
  screen.innerHTML = '<div class="view">' + VIEWS[r.name](r) + '</div>';
  screen.scrollTop = 0;
  if (MOUNT[r.name]) MOUNT[r.name](r);
  if (prev) wipe(); // le premier affichage n'a pas besoin de balayage
  document.title = TITLES[r.name] + ' · Kibôtos Arcade';
}
const TITLES = { accueil: 'Accueil', series: 'Mes séries', classeurs: 'Mes classeurs', classeur: 'Classeur', cartes: 'Mes cartes', carte: 'Fiche', ajout: 'Ajouter des cartes' };

// Balayage du canon à électrons : le nouvel écran se dévoile de haut en bas.
function wipe() {
  if (reduced()) return;
  const w = document.createElement('div');
  w.className = 'wipe';
  w.setAttribute('aria-hidden', 'true');
  $('#crt').appendChild(w);
  w.addEventListener('animationend', function (e) { if (e.target === w) w.remove(); });
  setTimeout(function () { w.remove(); }, 900);
}

brancherRouteur(route);
