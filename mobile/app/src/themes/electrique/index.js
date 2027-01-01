/** Le tableau se met sous tension. */
import { $ } from './outils.js';
import './donnees.js';
import './tete.js';
import './vues/accueil.js';
import './vues/baie.js';
import { sheetHTML, sheetOpen } from './vues/classeur.js';
import './vues/cartes.js';
import './vues/carte.js';
import './vues/ajout.js';
import { drawWires, energize } from './menu.js';
import { onRoute, render, syncOverlays } from './routeur.js';
import './toast.js';
import './actions.js';
import { menu } from './page.js';
import { cur, parse } from './adresse.js';

// Un autre objectif, un tirage déclaré : le même écran, au même endroit, sans entrée d'historique.
KB.objectifs.quandChange(({ page }) => {
  if (cur.name === 'classeur') history.replaceState(null, '', location.hash.replace(/^#\/classeur(\/\d+)?/, '#/classeur/' + page));
  const r = parse(), y = window.scrollY;
  cur.key = r.name + '/' + (r.arg != null ? r.arg : '');
  render(r, true);
  syncOverlays(r);
  if (sheetOpen) $('#sheet-in').innerHTML = sheetHTML();
  window.scrollTo(0, y);
});

let rz;
window.addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => { if (menu.open) { drawWires(); energize(false); } }, 120);
});
window.addEventListener('hashchange', onRoute);
if (!location.hash || location.hash === '#' || location.hash === '#/') history.replaceState(null, '', '#/accueil');
onRoute();
