/** Le classeur, planche après planche. */
import { $, esc, ico } from '../outils.js';
import { etat, nbPages, serie } from '../donnees.js';
import { MONTER, VUES } from './registre.js';
import { boutonObjectif } from './accueil.js';
import { brancherGlisse } from './glisse.js';
import { ouvrirReglages } from './reglages.js';
import { arrivee, majNav, planche } from './planche.js';

VUES.classeur = function () {
  const p = etat.page;
  return '' +
    '<header class="cl-tete"><div>' + (boutonObjectif(true) || '<p class="surtitre">Herbier · ' + serie.code + ' · ' + serie.total + ' cartes</p>') + '<h1 class="titre">' + esc(serie.name) + '</h1></div>' +
    '<span class="cl-actions"><button class="btn-reglages carre" type="button" data-kb="livre" aria-label="Grand classeur : deux pages, téléphone couché">' + ico('i-couche') + '</button><button class="btn-reglages carre" type="button" data-kb="reglages-classeur" aria-haspopup="dialog" aria-label="Ce classeur : couverture, format, pochettes vides">' + ico('i-palette') + '</button>' +
    '<button class="btn-reglages" type="button" data-act="reglages" aria-haspopup="dialog">' + ico('i-reglages') + '<span>Pages</span></button></span></header>' +
    '<div class="pile" id="pile" data-kb-cadre style="--ratio:' + (serie.binder.cols * 63 / (serie.binder.rows * 88)).toFixed(3) + '" data-reste="' + Math.min(2, nbPages() - p) + '">' + planche(p) + '</div>' +
    '<nav class="cl-nav" data-kb-suite aria-label="Tourner les pages">' +
    '<button class="cl-fleche" type="button" id="prec" data-act="tourner" data-sens="-1" aria-label="Page précédente">' + ico('i-prec') + '</button>' +
    '<button class="cl-page" type="button" data-act="reglages" aria-haspopup="dialog" id="cl-page"></button>' +
    '<button class="cl-fleche" type="button" id="suiv" data-act="tourner" data-sens="1" aria-label="Page suivante">' + ico('i-suiv') + '</button>' +
    '</nav>';
};

MONTER.classeur = function (a) {
  majNav();
  KB.caler();
  const pile = $('#pile');
  arrivee($('.planche', pile));
  brancherGlisse(pile);
  if (a.q.get('reglages') === '1') ouvrirReglages(true);
};
