/** La page, la tige et ses entrées. */
import { $, ico } from './outils.js';
import { FEUILLE_SVG, FLEUR_SVG, POUSSE_SVG } from './fleurs.js';

export const app = $('#app');
export const vue = $('#vue');

const FEUILLES = [
  { cle: 'accueil', href: '#/accueil', txt: 'Accueil', ico: 'i-accueil', cote: 'g', noeud: 1 },
  { cle: 'series', href: '#/series', txt: 'Mes séries', ico: 'i-series', cote: 'd', noeud: 1 },
  { cle: 'classeurs', href: '#/classeurs', txt: 'Mes classeurs', ico: 'i-classeur', cote: 'g', noeud: 2 },
  { cle: 'cartes', href: '#/cartes', txt: 'Mes cartes', ico: 'i-cartes', cote: 'd', noeud: 2 }
];
// Doublons et favoris sont des filtres de « Mes cartes » ; échanges et historique vivent sur la fiche et dans « Mes cartes ».
const RACINES = [
  { cle: 'verifier', txt: 'Vérifier une carte', ico: 'i-verifier' },
  { cle: 'carnet', txt: 'Carnet d’échange', ico: 'i-echanges' },
  { cle: 'catalogue', txt: 'Catalogue des séries', ico: 'i-catalogue' },
  { cle: 'reglages', txt: 'Réglages', ico: 'i-reglages' }
];
// hauteurs au-dessus du sol (px) : 1re paire de feuilles, 2e paire, cœur de la fleur
export const NOEUDS = { 1: 86, 2: 172, f: 264 };

app.insertAdjacentHTML('beforeend',
  '<div id="flottants"></div>' +
  '<nav class="sol" data-kb-sol="6" aria-label="Le sol : où vous êtes">' +
  '  <p class="sol-lieu"><svg class="piquet" viewBox="0 0 7 22" aria-hidden="true"><path d="M1 1H6V15L3.5 21L1 15Z" fill="#FBF8EE" stroke="#5C4835" stroke-width="1.2"/></svg><span id="sol-lieu">Accueil</span></p>' +
  '  <button class="bourgeon" id="bourgeon" type="button" aria-label="Ouvrir la tige : le menu" aria-expanded="false" aria-controls="tige">' + POUSSE_SVG + '<span class="lbl">Menu</span></button>' +
  '  <p class="sol-compte"><b id="sol-compte">0 / 0</b><small id="sol-quoi">cartes</small></p>' +
  '</nav>' +
  '<div class="tige" id="tige" role="dialog" aria-modal="true" aria-label="La tige : naviguer dans l’herbier">' +
  '  <div class="tige-voile" data-act="fermer-tige"></div>' +
  '  <div class="tige-plante" id="plante">' +
  '    <svg class="tige-svg" id="tige-svg" aria-hidden="true"><path class="tronc" id="tronc" d=""/></svg>' +
  '    <p class="tige-aide">Une <b>feuille</b> mène à une page, la <b>fleur</b> ajoute des cartes. Pressez le bourgeon et glissez vers le haut : la tige suit le pouce.</p>' +
  '    <a class="fleur" href="#/ajout" data-cible="ajout">' + FLEUR_SVG + '<span class="fleur-txt"><b>Ajouter</b><small>des cartes</small></span></a>' +
  FEUILLES.map(function (f) {
    return '<a class="feuille ' + f.cote + '" href="' + f.href + '" data-cible="' + f.cle + '" data-noeud="' + f.noeud + '">' + FEUILLE_SVG +
      '<span class="feuille-txt">' + ico(f.ico) + '<span>' + f.txt + '</span></span></a>';
  }).join('') +
  '    <button class="graine-fermer" type="button" data-act="fermer-tige" aria-label="Refermer la tige">' + ico('i-fermer') + '</button>' +
  '  </div>' +
  '  <div class="racines" id="racines">' +
  '    <svg class="racines-svg" id="racines-svg" aria-hidden="true"></svg>' +
  '    <p class="racines-titre">Dans les racines</p>' +
  '    <ul class="racines-liste">' + RACINES.map(function (r, i) {
    return '<li><button class="racine" type="button" data-racine="' + r.cle + '" style="--i:' + i + '">' + ico(r.ico, 'petit') + '<span>' + r.txt + '</span></button></li>';
  }).join('') + '</ul>' +
  '  </div>' +
  '</div>' +
  '<div id="volets"></div>' +
  '<div id="notes" aria-live="polite"></div>');

export const tige = $('#tige'), plante = $('#plante'), tronc = $('#tronc'), bourgeon = $('#bourgeon');
