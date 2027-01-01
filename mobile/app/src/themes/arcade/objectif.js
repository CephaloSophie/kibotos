/** Ce qu'un objectif change sur une carte : tirages tenus, tirages à trouver. */
import { esc } from './outils.js';
import { OBJ } from './donnees.js';
import { ic } from './sprites.js';

/** La marque d'une carte possédée dont un tirage manque : un signe sur la carte, ses mots sur la fiche. */
export function marqueTirage(c) {
  const m = OBJ.manque(c);
  if (!m.length) return '';
  const quoi = esc(m.join(', '));
  return '<span class="manque" data-kb-manque="' + c.index + '" title="Il manque : ' + quoi + '">' + ic('tirage') + '<span class="mq-t">+ ' + quoi + '</span></span>';
}
/** Ce que dit le signe, une fois par écran : « Reverse à trouver ». Rien si aucune de ces cartes ne le porte. */
export function legendeTirage(cartes) {
  const noms = new Set();
  cartes.forEach(function (c) { OBJ.manque(c).forEach(function (m) { noms.add(m); }); });
  return noms.size ? ic('tirage') + esc(noms.size > 1 ? 'Tirage' : Array.from(noms)[0]) + ' à trouver' : '';
}
export function direManque(c) {
  const m = OBJ.manque(c);
  return m.length ? ', il manque : ' + m.join(', ') : '';
}
