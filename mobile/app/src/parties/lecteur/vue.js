/** Ce que dit une lecture : une carte devant l'objectif, un vote, une consigne. */
import { ILLISIBLE_MS, SEUIL_FLOU } from './reglages.js';
import { poser, signalTenu, signalerUnMoment } from './viseur.js';
import { verifie } from './etat.js';

/** 2 décisions sur les 3 dernières ; le texte seul, sans image pour confirmer, 3 sur 3. */
export function majoritaire(votes) {
  const compte = {};
  for (let i = 0; i < votes.length; i++) {
    const v = votes[i];
    if (!v) continue;
    compte[v] = (compte[v] || 0) + 1;
    if (compte[v] >= (v.charAt(0) === 't' ? 3 : 2)) return v;
  }
  return null;
}

/** Une carte dans le cadre : de quoi lire (contraste), ou quelque chose de lu. */
export function compterVue(e, vu, mesure) {
  if (vu) e.derniereLecture = Date.now();
  const presente = vu || (mesure && mesure.nettete !== null);
  e.depuisPresente = presente ? (e.depuisPresente || Date.now()) : 0;
  const floue = mesure && mesure.nettete !== null && mesure.nettete < SEUIL_FLOU;
  e.flous = !vu && floue ? (e.flous || 0) + 1 : 0;
  return presente;
}
export function direVue(e, presente) {
  if (signalTenu()) return;
  if (e.bloque) { poser(verifie(e) ? e.ton : 'suivante'); return; }
  if (e.flous >= 3) { signalerUnMoment('floue'); e.flous = 0; return; }
  if (e.depuisPresente && Date.now() - e.depuisPresente > ILLISIBLE_MS) { signalerUnMoment('illisible'); e.depuisPresente = Date.now(); return; }
  poser(presente ? 'analyse' : 'cherche');
}
