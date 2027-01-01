/** La forge s'allume. */
import './outils.js';
import { BIBLIO, BUT, S } from './donnees.js';
import './objectif.js';
import './page.js';
import { redessiner, route } from './routeur.js';
import './vues/accueil.js';
import { coeurChange } from './vues/ratelier.js';
import './vues/classeur.js';
import './vues/filtres.js';
import './vues/cartes.js';
import './vues/carte.js';
import './vues/ajout.js';
import { applyHand, buildForge, setHubState } from './foyer.js';
import './foyerGestes.js';
import './toast.js';
import './actions.js';

let resizeT = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => { if (S.forge) buildForge(); }, 120);
});

BUT.quandChange(redessiner);
BIBLIO.quandChange(coeurChange);
window.addEventListener('hashchange', route);
applyHand();
setHubState();
route();
