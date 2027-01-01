/** L'adresse dit l'écran, l'écran se dessine. */
import { $, p3, reduit } from './outils.js';
import { etat, nbPages, parIndex } from './donnees.js';
import { vue } from './page.js';
import { fermerTige, ouvrirTige } from './tige.js';
import { MONTER, VUES } from './vues/registre.js';
import { quitterBiblio } from './vues/serre.js';
import { couper } from './vues/tourner.js';
import { ROUTES, lireAdresse } from './adresse.js';
import { majSol } from './sol.js';

export function naviguer(href) {
  if (href === location.hash) router(); else location.hash = href;
}

export function router() {
  const a = lireAdresse();
  if (!ROUTES[a.nom]) { location.replace('#/accueil'); return; }
  if (a.nom === 'classeur') {
    const n = parseInt(a.arg, 10);
    if (!(n >= 1 && n <= nbPages())) { location.replace('#/classeur/' + Math.min(nbPages(), Math.max(1, n || 1)) + (a.q.toString() ? '?' + a.q : '')); return; }
    etat.page = n;
  }
  if (a.nom === 'carte' && !parIndex.has(parseInt(a.arg, 10))) { location.replace('#/cartes'); return; }
  if (a.nom !== 'ajout') etat.precedente = '#/' + a.nom + (a.nom === 'classeur' ? '/' + etat.page : a.arg ? '/' + a.arg : '');
  rendre(a);
}

function toutFermer() {
  fermerTige(true);
  couper();
  quitterBiblio();
  $('#volets').innerHTML = '';
  $('#flottants').innerHTML = '';
  document.body.classList.remove('fige');
}

export function rendre(a, sansEntree) {
  toutFermer();
  etat.route = a.nom;
  vue.innerHTML = VUES[a.nom](a);
  if (!sansEntree) window.scrollTo(0, 0);
  if (!sansEntree && !reduit()) { vue.classList.remove('entre'); void vue.offsetWidth; vue.classList.add('entre'); }
  if (MONTER[a.nom]) MONTER[a.nom](a);
  majSol();
  document.title = (a.nom === 'carte' ? 'Fiche n° ' + p3(a.arg) : ROUTES[a.nom]) + ' · Kibôtos, l’herbier';
  if (a.q.get('menu') === '1') ouvrirTige(true);
  if (!sansEntree) vue.focus({ preventScroll: true });
}
