/** Le jardin s'ouvre. */
import './outils.js';
import { etat } from './donnees.js';
import './cachets.js';
import './fleurs.js';
import './page.js';
import './tige.js';
import './tigeGestes.js';
import { rendre, router } from './routeur.js';
import './vues/registre.js';
import './vues/accueil.js';
import './vues/serre.js';
import './vues/classeur.js';
import './vues/tourner.js';
import './vues/glisse.js';
import './vues/reglages.js';
import './vues/cartes.js';
import './vues/jardiniere.js';
import './vues/carte.js';
import './vues/ajout.js';
import './actions.js';
import { lireAdresse } from './adresse.js';

// Un autre objectif, un tirage de plus : le même écran, redessiné sur place, sans entrée d'historique.
KB.objectifs.quandChange(function (x) {
  if (etat.route === 'classeur') { etat.page = x.page; history.replaceState(null, '', '#/classeur/' + x.page); }
  rendre(lireAdresse(), true);
});

window.addEventListener('hashchange', router);
router();
