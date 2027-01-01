/** Le carnet s'ouvre. */
import './outils.js';
import './donnees.js';
import './objectif.js';
import './billet.js';
import { routeur } from './routeur.js';
import './vues/accueil.js';
import { Etagere } from './vues/etagere.js';
import './vues/feuille.js';
import './vues/reglages.js';
import { Classeur } from './vues/classeur.js';
import './vues/cartes.js';
import './vues/carte.js';
import './sommaire.js';
import './vues/ajout.js';
import './actions.js';
import './onglets.js';
import { rafraichir, vueNom } from './adresse.js';

KB.bibliotheque.quandChange(function (cle) { if (vueNom === 'classeurs' || vueNom === 'series') Etagere.coeur(cle); });
// Un autre objectif, ou un tirage de plus : l'écran se redessine sur place, le classeur à la page qui montre encore la carte.
KB.objectifs.quandChange(function (x) {
  if (vueNom === 'classeur') { Classeur.finir(); Classeur.validerPage(x.page); }
  rafraichir();
});

window.addEventListener('hashchange', routeur);
window.addEventListener('resize', function () { if (Classeur.anim) Classeur.finir(); });
routeur();
