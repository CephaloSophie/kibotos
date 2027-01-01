/** Le jour se lève. */
import { $ } from './outils.js';
import { BUT, etat } from './donnees.js';
import './heures.js';
import './sceau.js';
import { route } from './routeur.js';
import { vueAccueil } from './vues/accueil.js';
import { dresser } from './vues/fouille.js';
import { vueClasseur } from './vues/classeur.js';
import './vues/tourner.js';
import { majGrille, majStrates } from './vues/cartes.js';
import { vueCarte } from './vues/carte.js';
import './vues/ajout.js';
import { construireCadran, placer } from './cadran.js';
import './cadranGestes.js';
import { dimCanvas } from './grains.js';
import './annonce.js';
import './actions.js';
import { lireAdresse, remplacer } from './adresse.js';

window.addEventListener('resize', function () { dimCanvas(); placer(); });

// Un autre objectif, un tirage de plus : l'écran courant se redessine sur place, sans nouvelle entrée d'historique.
BUT.quandChange(function (x) {
  const y = window.scrollY;
  if (etat.vue === 'accueil') vueAccueil();
  else if (etat.vue === 'classeur') {
    const revers = etat.revers;
    if (x.page && x.page !== etat.page) remplacer('#/classeur/' + x.page + (revers ? '?reglages=1' : ''));
    vueClasseur(x.page || etat.page, revers);
  }
  else if (etat.vue === 'cartes') { majStrates(); majGrille(); }
  else if (etat.vue === 'carte') vueCarte(+lireAdresse().parts[1]);
  else if ($('#rayon')) dresser(true);
  window.scrollTo(0, y);
});

construireCadran();
placer();
route();
