/** Le retour d'une fiche : vers l'écran d'où on l'a ouverte. */
import { natif } from './config.js';
import { fermerFeuille } from './feuille.js';
import { carnet, livre, mur } from './espaces.js';
import { sons } from './sons.js';
import { lecteur } from './lecteur.js';

/* Le retour d'une fiche de carte : vers la page d'où on l'a ouverte.
   Chaque entrée de l'historique reçoit un numéro (kbId, dans history.state) et retient
   celle d'avant. De la fiche, on remonte cette chaîne jusqu'à la première page qui n'est
   pas une fiche — le classeur, « Mes cartes »… — et on y revient par history.go(-pas) :
   les cartes vues entre-temps (précédente, suivante) ne s'empilent pas sur le retour.
   La chaîne vit dans sessionStorage, pour survivre au rechargement d'un thème. */
const PARCOURS = 'kb.parcours';
const HISTORIQUE_MAX = 50;
const parcours = (function () {
  try { const p = JSON.parse(sessionStorage.getItem(PARCOURS)); if (p && p.e) return p; } catch (e) { /* illisible : on repart */ }
  return { n: 0, e: {}, ici: null, l: history.length };
})();
const NOMS_ECRANS = {
  accueil: ['Accueil', 'à l’accueil'], series: ['Mes séries', 'à Mes séries'], classeurs: ['Mes classeurs', 'à Mes classeurs'],
  classeur: ['Classeur', 'au classeur'], cartes: ['Mes cartes', 'à Mes cartes'], ajout: ['Ajouter', 'à l’ajout']
};
export function estFiche(h) { return /^#\/carte\//.test(h || ''); }
function ecranDe(h) { return (String(h || '').match(/^#\/([a-z]+)/) || [])[1] || ''; }

function noterEntree(e) {
  // La page quittée a pu changer d'adresse sans événement (page tournée, filtre) : oldURL fait foi.
  if (e && e.oldURL && parcours.e[parcours.ici]) {
    const i = e.oldURL.indexOf('#');
    parcours.e[parcours.ici][0] = i < 0 ? '' : e.oldURL.slice(i);
  }
  const st = history.state;
  let id = st && st.kbId;
  if (!id || !parcours.e[id]) {
    // Entrée jamais vue : poussée si l'historique s'est allongé, sinon elle en remplace une.
    // Chrome n'en garde que 50 : au plafond, la longueur ne bouge plus, et un changement
    // d'ancre est presque toujours une page de plus (les thèmes remplacent sans événement).
    const pousse = history.length > parcours.l || history.length >= HISTORIQUE_MAX, avant = parcours.e[parcours.ici];
    id = ++parcours.n;
    parcours.e[id] = [location.hash, pousse ? parcours.ici : (avant ? avant[1] : null), location.pathname];
    try { history.replaceState(Object.assign({}, st || {}, { kbId: id }), ''); } catch (x) { /* état refusé : la chaîne s'arrête là */ }
  } else parcours.e[id][0] = location.hash;
  parcours.ici = id;
  parcours.l = history.length;
  const ids = Object.keys(parcours.e);
  if (ids.length > 150) ids.slice(0, ids.length - 100).forEach(function (k) { delete parcours.e[k]; });
  try { sessionStorage.setItem(PARCOURS, JSON.stringify(parcours)); } catch (x) { /* navigation privée pleine : sans conséquence */ }
}
noterEntree();
window.addEventListener('hashchange', noterEntree);
window.addEventListener('hashchange', function (e) {
  // Un écran de plus, pas une page tournée ni un filtre dans le même écran.
  if (ecranDe(location.hash) !== ecranDe(e.oldURL && e.oldURL.slice(e.oldURL.indexOf('#')))) sons.jouer('ecran');
});

/**
 * L'historique tel que le navigateur le tient (Navigation API : Chrome, le WebView
 * d'Android) : de la fiche, on remonte les entrées jusqu'à la première qui n'est pas
 * une fiche. Juste même au-delà des 50 entrées que Chrome garde. null s'il ne le dit pas.
 */
function origineParNavigation() {
  const N = window.navigation;
  if (!N || !N.currentEntry || typeof N.entries !== 'function') return null;
  const entrees = N.entries(), i = N.currentEntry.index;
  if (!(i >= 0) || !entrees[i]) return null;
  for (let j = i; j >= 0; j--) {
    let u;
    try { u = new URL(entrees[j].url); } catch (e) { return null; }
    if (u.pathname !== location.pathname) return null;
    if (!estFiche(u.hash)) return j < i && NOMS_ECRANS[ecranDe(u.hash)] ? { hash: u.hash, pas: i - j } : null;
  }
  return null;
}

/** D'où vient la fiche affichée : { hash, nom, libelle, vers, pas }, « Mes cartes » à défaut. */
export function retourFiche() {
  const nav = estFiche(location.hash) ? origineParNavigation() : null;
  if (nav) {
    const n = ecranDe(nav.hash);
    return { hash: nav.hash, nom: n, libelle: NOMS_ECRANS[n][0], vers: NOMS_ECRANS[n][1], pas: nav.pas };
  }
  let id = parcours.ici, x = parcours.e[id], pas = 0;
  while (x && estFiche(x[0]) && pas < 100) { id = x[1]; x = parcours.e[id]; pas++; }
  const connu = x && pas > 0 && x[2] === location.pathname && NOMS_ECRANS[ecranDe(x[0])];
  const hash = connu ? x[0] : '#/cartes', nom = connu ? ecranDe(hash) : 'cartes';
  return { hash: hash, nom: nom, libelle: NOMS_ECRANS[nom][0], vers: NOMS_ECRANS[nom][1], pas: connu ? pas : 0 };
}
export function revenir() {
  const r = retourFiche();
  if (!r.pas) { location.replace(r.hash); return; }
  // Si l'historique ne mène pas là (entrée effacée par le système), on y va sans empiler.
  let garde = null;
  function verifier() {
    window.removeEventListener('hashchange', verifier);
    clearTimeout(garde);
    if (ecranDe(location.hash) !== r.nom) location.replace(r.hash);
  }
  garde = setTimeout(verifier, 1200);
  window.addEventListener('hashchange', verifier);
  history.go(-r.pas);
}

/* Bouton retour d'Android : d'abord la feuille ouverte, puis l'historique, puis quitter. */
function brancherRetour() {
  const App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (!App || !App.addListener) return;
  App.addListener('backButton', function () {
    if (lecteur.fermer()) return;
    if (fermerFeuille()) return;
    if (carnet.retour()) return;
    if (mur.retour()) return;
    if (livre.retour()) return;
    const accueil = !location.hash || location.hash === '#/accueil' || location.hash === '#/';
    if (accueil) { App.exitApp(); return; }
    // canGoBack du WebView ignore les changements d'ancre : on tente le
    // retour, et faute d'historique on remonte à l'accueil.
    const avant = location.href;
    history.back();
    setTimeout(function () { if (location.href === avant) location.hash = '#/accueil'; }, 350);
  });
}
if (natif) brancherRetour();
