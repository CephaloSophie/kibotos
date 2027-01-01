/** L'adresse dit l'écran, l'écran se dessine. */
import { TITRES, VUES } from './registre.js';
import { $, reduit } from './outils.js';
import { state } from './donnees.js';
import { Feuille } from './vues/feuille.js';
import { Classeur } from './vues/classeur.js';
import { Sommaire } from './sommaire.js';
import { Ajout } from './vues/ajout.js';
import { brancherRouteur, lire, poserVue, vueCle } from './adresse.js';
import { syncOnglets } from './onglets.js';

export function routeur() {
  const r = lire();
  if (!r) { location.replace('#/accueil'); return; }
  if (r.nom === 'ajout') {
    if (!vueCle) { state.ajoutDirect = true; afficherVue({ nom: 'accueil', q: new URLSearchParams() }, false); }
    Ajout.ouvrir();
    synchroniser(r);
    return;
  }
  Ajout.fermer();
  const cle = r.nom === 'classeur' ? 'classeur' : r.nom + '/' + (r.carte || '');
  if (cle !== vueCle) afficherVue(r, vueCle !== null);
  else if (r.nom === 'classeur' && r.page !== state.page) Classeur.tourner(r.page);
  synchroniser(r);
}

function afficherVue(r, anime) {
  poserVue(r.nom === 'classeur' ? 'classeur' : r.nom + '/' + (r.carte || ''), r.nom);
  if (r.nom === 'classeur') state.page = r.page;
  const vue = $('#vue');
  vue.innerHTML = VUES[r.nom].html(r);
  if (VUES[r.nom].apres) VUES[r.nom].apres(r);
  window.scrollTo(0, 0);
  document.title = TITRES[r.nom] + ' · Kibôtos — l’atelier papier';
  syncOnglets();
  if (anime && !reduit()) {
    feuilleter();
    vue.classList.remove('arrive'); void vue.offsetWidth; vue.classList.add('arrive');
  }
}
function feuilleter() {
  const f = $('#feuilletage');
  f.classList.remove('joue'); void f.offsetWidth; f.classList.add('joue');
  setTimeout(function () { f.classList.remove('joue'); }, 720);
}
function synchroniser(r, parApp) {
  if (r.q.get('menu') === '1') Sommaire.ouvrir(parApp); else Sommaire.fermer();
  const feuille = r.nom === 'classeur' && r.q.get('reglages') === '1' ? 'reglages' : r.nom === 'cartes' && r.q.get('filtres') === '1' ? 'filtres' : null;
  Feuille.montrer(feuille, parApp);
}

brancherRouteur({ afficherVue, synchroniser });
