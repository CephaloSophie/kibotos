/** Le classeur, page après page. */
import { $, esc } from '../outils.js';
import { COLS, OBJ, ROWS, SERIE, state } from '../donnees.js';
import { ic } from '../sprites.js';
import { MOUNT, VIEWS } from '../registre.js';
import { turn } from './tourner.js';
import { paintBinder } from './pochettes.js';

VIEWS.classeur = function () {
  return '' +
    '<div class="binder">' +
      '<header class="b-head">' +
        titreClasseur() +
        '<span class="b-actions"><button class="svc carre" type="button" data-kb="livre" aria-label="Grand classeur : deux pages, téléphone couché">' + ic('couche') + '</button><button class="svc carre" type="button" data-kb="reglages-classeur" aria-haspopup="dialog" aria-label="Ce classeur : couverture, format, pochettes vides">' + ic('palette') + '</button>' +
        '<button class="svc" type="button" data-act="reglages" aria-label="Les pages du classeur (mode service)">' + ic('dip') + '<span>Pages</span></button></span>' +
      '</header>' +
      '<div class="b-stage" id="bStage"><div class="pockets" id="pockets" style="--rows:' + ROWS + ';--cols:' + COLS + '"></div></div>' +
      '<footer class="b-foot">' +
        '<button class="pg" type="button" data-act="prev" aria-label="Page précédente">' + ic('gauche') + '</button>' +
        '<div class="pg-mid"><p class="pg-lbl" id="pgLbl" aria-live="polite"></p><div class="pg-dots" id="pgDots" aria-hidden="true"></div><p class="legende" id="pgLegende"></p></div>' +
        '<button class="pg" type="button" data-act="next" aria-label="Page suivante">' + ic('droite') + '</button>' +
      '</footer>' +
    '</div>';
};

export function sheetHTML() {
  return '' +
    '<div class="sheet-back" data-act="close-sheet"></div>' +
    '<section class="sheet" role="dialog" aria-modal="true" aria-labelledby="svc-t" tabindex="-1">' +
      '<header class="sh-head"><div><p class="sh-k">Test · réglages</p><h2 class="sh-t" id="svc-t">Service mode</h2></div>' +
        '<button class="x" type="button" data-act="close-sheet" aria-label="Fermer les réglages">' + ic('croix') + '</button></header>' +
      '<div class="sh-body">' +
        '<div class="dip-row">' +
          '<div class="dip-txt"><p class="dip-lbl" id="dip-l">Marquer les pages complètes</p><p class="dip-sub">Liseré doré et plaque « Page complète ».</p></div>' +
          '<button class="dip" type="button" role="switch" aria-labelledby="dip-l" aria-checked="' + state.mark + '" data-act="toggle-mark">' +
            '<span class="dip-slot"><span class="dip-knob"></span></span><span class="dip-state"></span></button>' +
        '</div>' +
        '<div class="map-head"><h3 class="sh-sub">Carte des pages</h3><p class="map-sum" id="mapSum"></p></div>' +
        '<div class="map" id="map"></div>' +
      '</div>' +
      '<footer class="sh-foot"><button class="btn btn-cyan wide" type="button" data-act="next-missing" id="nextMiss"></button></footer>' +
    '</section>';
}
MOUNT.classeur = function (r) {
  paintBinder(r.page, false);
  const stage = $('#bStage');
  let x0 = null, y0 = 0, moved = false;
  stage.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; moved = false; });
  stage.addEventListener('pointermove', function (e) { if (x0 !== null && Math.abs(e.clientX - x0) > 10) moved = true; });
  stage.addEventListener('pointerup', function (e) {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    x0 = null;
    // Seuls les gestes franchement horizontaux tournent la page.
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1);
  });
  stage.addEventListener('pointercancel', function () { x0 = null; });
  stage.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
};
/* Le nom de la série, et dessous l'objectif quand il y en a un : la page se lit au pied, entre ses flèches. */
function titreClasseur() {
  const nom = '<span class="stage">' + esc(SERIE.name) + '</span>';
  if (!OBJ.liste().length) return '<p class="b-title">' + nom + '<span class="b-serie">' + esc(SERIE.code) + '</span></p>';
  const a = OBJ.actif();
  return '<button type="button" class="b-title" data-kb="objectifs" aria-haspopup="dialog" aria-label="' + esc(SERIE.name) + '. Objectif : ' + esc(a.nom) + ', ' + Math.floor(a.pct) + ' %. Changer d’objectif">' + nom +
    '<span class="b-but">' + ic('drapeau') + '<span class="b-but-n long">' + esc(a.nom) + '</span><span class="b-but-n court">' + esc(a.court) + '</span><b>' + Math.floor(a.pct) + ' %</b></span></button>';
}
