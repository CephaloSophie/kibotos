/** Le sol : où l'on est, où en est la série. */
import { $, p3 } from './outils.js';
import { ROUTES, lireAdresse } from './adresse.js';
import { etat } from './donnees.js';

export function majSol() {
  const o = KB.objectifs.actif();
  $('#sol-compte').textContent = o.owned + ' / ' + o.total;
  $('#sol-quoi').textContent = o.cle ? o.court : 'cartes';
  const a = lireAdresse();
  $('#sol-lieu').textContent = a.nom === 'carte' ? 'Fiche n° ' + p3(a.arg) : a.nom === 'classeur' ? 'Classeur · p. ' + etat.page : (ROUTES[a.nom] || 'Accueil');
}
