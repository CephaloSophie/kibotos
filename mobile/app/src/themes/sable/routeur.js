/** L'adresse dit l'écran, l'écran se dessine. */
import { $, clamp } from './outils.js';
import { etat, nbPages, parIndex } from './donnees.js';
import { titreDe, vueAccueil } from './vues/accueil.js';
import { vueFouille } from './vues/fouille.js';
import { vueClasseur } from './vues/classeur.js';
import { retourner, tourner } from './vues/tourner.js';
import { vueCartes } from './vues/cartes.js';
import { vueCarte } from './vues/carte.js';
import { vueAjout } from './vues/ajout.js';
import { allerHeureCadran, cad, fermerCadran, ouvrirCadran } from './cadran.js';
import { brancherRouteur, lireAdresse, remplacer } from './adresse.js';
import { couche } from './page.js';

function heureDeVue(v, q) {
  if (v === 'accueil') return 0;
  if (v === 'series') return 1;
  if (v === 'classeurs' || v === 'classeur') return 2;
  if (v === 'cartes' || v === 'carte') {
    if (q && q.get('voir') === 'double') return 4;
    if (q && q.get('liste')) return 5;
    return 3;
  }
  return 0;
}

export function route() {
  const a = lireAdresse(), v = a.parts[0];
  let q = a.q, r = null;
  if (v === 'accueil') r = { vue: 'accueil' };
  else if (v === 'series') r = { vue: 'series' };
  else if (v === 'classeurs') r = { vue: 'classeurs' };
  else if (v === 'classeur') {
    const n = clamp(parseInt(a.parts[1], 10) || 1, 1, nbPages());
    if (String(n) !== a.parts[1]) remplacer('#/classeur/' + n);
    r = { vue: 'classeur', page: n };
  } else if (v === 'cartes') r = { vue: 'cartes' };
  else if (v === 'carte') { const k = parseInt(a.parts[1], 10); if (parIndex.has(k)) r = { vue: 'carte', index: k }; }
  else if (v === 'ajout') r = { vue: 'ajout' };
  if (!r) { remplacer('#/accueil'); r = { vue: 'accueil' }; q = new URLSearchParams(); }

  // Même classeur, autre page : le vent tourne la page au lieu de tout redessiner.
  if (r.vue === 'classeur' && etat.vue === 'classeur' && $('#niches')) {
    if (r.page !== etat.page) tourner(r.page, { sansAdresse: true });
    if (q.get('reglages') === '1' && !etat.revers) retourner(true);
    if (q.get('menu') === '1') ouvrirCadran(); else if (cad.ouvert) fermerCadran(true);
    return;
  }
  if (etat.vue && etat.vue !== 'ajout' && r.vue === 'ajout') etat.retour = '#/' + lireAdresseAvant;
  etat.vue = r.vue;
  document.documentElement.setAttribute('data-vue', r.vue);
  document.documentElement.classList.remove('strates-ouvertes', 'fige');
  couche.innerHTML = '';
  if (r.vue === 'accueil') vueAccueil();
  else if (r.vue === 'series' || r.vue === 'classeurs') vueFouille(r.vue);
  else if (r.vue === 'classeur') vueClasseur(r.page, q.get('reglages') === '1');
  else if (r.vue === 'cartes') vueCartes(q);
  else if (r.vue === 'carte') vueCarte(r.index);
  else if (r.vue === 'ajout') vueAjout();
  window.scrollTo(0, 0);
  allerHeureCadran(heureDeVue(r.vue, q));
  if (q.get('menu') === '1') ouvrirCadran(true); else if (cad.ouvert) fermerCadran(true);
  document.title = titreDe(r) + ' · Kibôtos';
}
let lireAdresseAvant = 'accueil';
window.addEventListener('hashchange', function (e) {
  const avant = (e.oldURL || '').split('#/')[1];
  if (avant && avant.indexOf('ajout') !== 0) lireAdresseAvant = avant.split('?')[0];
  route();
});
brancherRouteur(route);
