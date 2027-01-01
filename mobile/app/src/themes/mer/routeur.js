/** L'adresse dit l'écran ; on plonge ou on remonte. */
import { $, mvtReduit } from './outils.js';
import { etat } from './donnees.js';
import { LIEUX } from './lieux.js';
import { animerSonde, bullesPlongee } from './eau.js';
import { majMaree, ouvrirMaree } from './maree.js';
import { ecranAccueil } from './vues/accueil.js';
import { ecranBibliotheque } from './vues/bibliotheque.js';
import { ecranClasseur } from './vues/classeur.js';
import { ecranCartes } from './vues/cartes.js';
import { ecranCarte } from './vues/carte.js';
import { ecranAjout } from './vues/ajout.js';
import { adresse, lireHash } from './adresse.js';

const ECRANS = { accueil: ecranAccueil, series: ecranBibliotheque, classeurs: ecranBibliotheque, classeur: ecranClasseur, cartes: ecranCartes, carte: ecranCarte, ajout: ecranAjout };
const main = $('#ecran');
export let courant = null;

export function rendre() {
  let r = lireHash();
  if (!r) { history.replaceState(null, '', '#/accueil'); r = lireHash(); }
  const prec = etat.route;
  etat.route = r;
  if (r.nom === 'ajout' && prec && prec.nom !== 'ajout') etat.retourAjout = adresse({ nom: prec.nom, param: prec.param, q: new URLSearchParams() });

  if (courant && courant.nom === r.nom && courant.api.maj && courant.api.maj(r)) {
    /* même écran : mis à jour sur place */
  } else {
    changerEcran(r);
  }
  ouvrirMaree(r.q.get('menu') === '1', { maj: false });
  majMaree();
}

/** Dresse un écran et son calque, et en fait l'écran courant ; il se démonte par `demonter`. */
export function monter(r) {
  document.body.dataset.zone = LIEUX[r.nom].zone;
  document.body.classList.toggle('sans-maree', r.nom === 'ajout');
  const el = document.createElement('section');
  el.className = 'ecran ecran--' + r.nom;
  el.setAttribute('aria-label', r.nom === 'accueil' ? 'Tableau de bord' : r.nom === 'series' ? 'Mes séries' : r.nom === 'classeurs' ? 'Mes classeurs' : r.nom === 'cartes' ? 'Mes cartes' : r.nom === 'classeur' ? 'Classeur' : r.nom === 'ajout' ? 'Ajouter des cartes' : 'Fiche de la carte');
  const calque = document.createElement('div');
  calque.className = 'calque';
  main.appendChild(el);
  document.body.appendChild(calque);
  courant = { nom: r.nom, el: el, calque: calque, api: ECRANS[r.nom](el, r, calque) || {} };
}
export function demonter(e) {
  if (e.api.detruire) e.api.detruire();
  e.calque.remove();
}

function changerEcran(r) {
  const ancien = courant, sens = ancien && ancien.api.sens ? ancien.api.sens(r) : 1;
  if (ancien) demonter(ancien);
  monter(r);
  const el = courant.el;
  if (ancien && mvtReduit.matches) ancien.el.remove();
  else if (ancien) {
    const pa = LIEUX[ancien.nom].prof, pn = LIEUX[r.nom].prof;
    const mouv = pn > pa ? 'bas' : pn < pa ? 'haut' : 'cote';
    ancien.el.style.setProperty('--sens', sens); el.style.setProperty('--sens', sens);
    ancien.el.classList.add(mouv === 'bas' ? 'sort-haut' : mouv === 'haut' ? 'sort-bas' : 'sort-cote');
    el.classList.add(mouv === 'bas' ? 'entre-bas' : mouv === 'haut' ? 'entre-haut' : 'entre-cote');
    ancien.el.setAttribute('aria-hidden', 'true'); ancien.el.inert = true;
    setTimeout(function () { ancien.el.remove(); }, 460);
    el.addEventListener('animationend', function fin(ev) { if (ev.target === el) { el.classList.remove('entre-bas', 'entre-haut', 'entre-cote'); el.removeEventListener('animationend', fin); } });
    if (mouv !== 'cote') bullesPlongee(mouv === 'bas');
    animerSonde(el, pa, pn);
  }
  const h = $('h1', el);
  document.title = (h ? h.textContent + ' · ' : '') + 'Kibôtos · Le grand large';
}
