/** On prend la mer. */
import './outils.js';
import { etat, objectifs } from './donnees.js';
import './objectif.js';
import './lieux.js';
import { dessinerVagues, peuplerMer, texturerCaustiques } from './eau.js';
import { construireMaree, geste, haute, mareeOuverte, ouvrirMaree } from './maree.js';
import './vues/sondes.js';
import './vues/accueil.js';
import './vues/bibliotheque.js';
import './vues/classeur.js';
import './vues/filtres.js';
import './vues/cartes.js';
import './vues/carte.js';
import './vues/ajout.js';
import { courant, demonter, monter, rendre } from './routeur.js';
import { remplacerAdresse } from './adresse.js';

/* Un objectif ou un tirage a changé : le même écran, redessiné à sa place, sans entrée d'historique. */
objectifs.quandChange(function (info) {
  if (!courant) return;
  const ancien = courant, haut = ancien.el.scrollTop;
  if (ancien.nom === 'classeur') remplacerAdresse('#/classeur/' + info.page);
  demonter(ancien);
  ancien.el.remove();
  monter(etat.route);
  courant.el.scrollTop = haut;
});
KB.bibliotheque.quandChange(function () { if (courant && courant.api.ranger) courant.api.ranger(); });

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    if (mareeOuverte) { ouvrirMaree(false, { focus: true }); return; }
    if (courant && courant.api.echap && courant.api.echap()) return;
    return;
  }
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  if (mareeOuverte || e.altKey || e.ctrlKey || e.metaKey) return;
  if (courant && courant.api.touche && courant.api.touche(e)) e.preventDefault();
});

texturerCaustiques();
peuplerMer();
dessinerVagues();
construireMaree();
geste();
haute.inert = true;

window.addEventListener('hashchange', rendre);
document.body.classList.add('sans-transition');
rendre();
requestAnimationFrame(function () { requestAnimationFrame(function () { document.body.classList.remove('sans-transition'); }); });
