/** Ce qu'un objectif change sur une carte. */
import { esc, ico, pad3, pluriel } from './outils.js';
import { objectifs } from './donnees.js';

/** Le tirage qui manque à une carte déjà là : « + Reverse », « + 2 tirages » ; la première lettre ou le nombre seul sur une petite pochette. */
export function marqueTirage(c) {
  const manque = objectifs.manque(c), n = manque.length;
  if (!n) return '';
  const signe = n > 1 ? n + '<i> tirages</i>' : esc(manque[0].charAt(0).toUpperCase()) + '<i>' + esc(manque[0].slice(1)) + '</i>';
  return '<span class="tirage-manque" data-kb-manque="' + c.index + '" title="' + esc(manque.join(', ')) + ' à trouver">+ ' + signe + '</span>';
}
/** Ce qu'un lecteur d'écran dit d'une carte possédée. */
export function direCarte(c) {
  const manque = objectifs.manque(c);
  return esc(c.name) + ', n° ' + pad3(c.index) + ', ' + pluriel(c.qty, 'exemplaire', 'exemplaires') + (manque.length ? ', ' + esc(manque.join(', ')) + ' à trouver' : '');
}
/** La fiole : l'objectif et son niveau d'eau, qui ouvre le choix. Rien sur une série sans objectif. */
export function fiole() {
  if (!objectifs.liste().length) return '';
  const o = objectifs.actif(), pct = Math.floor(o.pct);
  return '<button type="button" class="fiole" data-kb="objectifs" aria-haspopup="dialog" aria-label="' + esc(o.nom) + ' · ' + pct + ' % : changer d’objectif">' +
    '<span class="fiole__verre"><span class="fiole__eau" style="--n:' + o.pct / 100 + '"></span><b><span class="but-long">' + esc(o.nom) + '</span><span class="but-court">' + esc(o.court) + '</span></b><span class="num">' + pct + ' %</span>' + ico('i-suiv') + '</span></button>';
}
