/** Le moteur de l'APK : son cadre, son mode, et ce que dit une rafale qui n'a rien donné. */
import { plugin } from './etat.js';
import { PRESENCE_LIGNES, SEUIL_FLOU_NATIF } from './reglages.js';
import { poser, signalerUnMoment, vibrer } from './viseur.js';

/** Le cadre de la carte, en fractions de la page (la caméra native la remplit). */
export function cadreFractions(e) {
  const r = e.ui.cadre.getBoundingClientRect(), W = window.innerWidth || 1, H = window.innerHeight || 1;
  return { x: r.left / W, y: r.top / H, w: r.width / W, h: r.height / H };
}

export function natifMode(e, mode) {
  const P = plugin();
  if (P) P.regler({ mode: mode, cadre: cadreFractions(e) }).catch(function () {});
}

export function nettetes(e) { return e.lectures.map(function (d) { return d.nettete || 0; }).sort(function (a, b) { return a - b; }); }

export function lignesLues(e) { return Math.max.apply(null, e.lectures.map(function (d) { return (d.lignes || []).length; }).concat([0])); }

export function direRate(nets, lignes) {
  if (nets.length && nets[nets.length - 1] < SEUIL_FLOU_NATIF) { signalerUnMoment('floue'); vibrer([20, 60, 20]); return; }
  // Du texte, mais ni numéro ni nom : on le dit, et on recommence seul.
  if (lignes >= PRESENCE_LIGNES) { signalerUnMoment('illisible'); vibrer([20, 60, 20]); return; }
  poser('cherche');
}
