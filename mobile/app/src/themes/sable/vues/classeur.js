/** Le classeur, niche après niche. */
import { $, esc, ic } from '../outils.js';
import { SERIE, etat } from '../donnees.js';
import { choixObjectif } from './accueil.js';
import { brancherBalayage, retourner } from './tourner.js';
import { couche, scene } from '../page.js';
import { htmlNiches, majFolio, majSceau } from './niches.js';

export function vueClasseur(page, reglages) {
  etat.page = page; etat.revers = false;
  const h = '<section class="vue vue-classeur">' +
    '<header class="tete-classeur"><div>' +
    (choixObjectif() || '<p class="heure-k"><span class="num">III</span>Classeur</p>') +
    '<h1 class="titre">' + esc(SERIE.name) + '</h1><ol class="folio-points" id="points" aria-hidden="true"></ol></div>' +
    '<span class="tete-actions"><button class="rond" type="button" data-kb="livre" aria-label="Grand classeur : deux pages, téléphone couché">' + ic('couche') + '</button><button class="rond" type="button" data-kb="reglages-classeur" aria-haspopup="dialog" aria-label="Ce classeur : couverture, format, pochettes vides">' + ic('palette') + '</button>' +
    '<button class="rond rond--texte" type="button" data-action="revers" aria-expanded="false" aria-label="Les pages : retourner la tablette">' + ic('revers') + '<span aria-hidden="true">Pages</span></button></span></header>' +
    '<div class="scene-tablette"><div class="tablette" id="tablette" data-kb-cadre style="--ratio:' + (SERIE.binder.cols * 63 / (SERIE.binder.rows * 88)).toFixed(3) + '">' +
    '<div class="face face-avant" id="avant"><div class="linteau"><p class="folio-txt" id="folio" aria-live="polite"></p><span id="plage"></span><span class="sceau-place" id="sceau-place"></span></div>' +
    '<div class="niches" id="niches" style="--cols:' + SERIE.binder.cols + '" data-cols="' + KB.classeur.colonnes() + '">' + htmlNiches(page) + '</div></div>' +
    '<div class="face face-revers" id="revers-face" aria-hidden="true"></div>' +
    '</div></div>' +
    '<div class="socle" id="socle" data-kb-suite aria-live="polite"></div>' +
    '<p class="vh">Balayez la tablette pour tourner la page ; les flèches du clavier aussi.</p></section>';
  scene.innerHTML = h;
  couche.innerHTML =
    '<button class="tourne tourne-prec" type="button" data-action="prec" id="btn-prec"></button>' +
    '<button class="tourne tourne-suiv" type="button" data-action="suiv" id="btn-suiv"></button>';
  majFolio();
  majSceau(false);
  KB.caler();
  brancherBalayage($('#tablette'));
  if (reglages) retourner(true, true);
}
