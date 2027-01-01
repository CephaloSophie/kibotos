/** L'adresse : la lire, l'écrire, sans changer d'écran. */
import { clamp } from './outils.js';
import { cartes, etat, nbPages } from './donnees.js';
import { LIEUX } from './lieux.js';

export function lireHash() {
  const m = (location.hash || '').match(/^#\/([a-z]+)(?:\/(\d+))?\/?(?:\?(.*))?$/);
  if (!m || !LIEUX[m[1]]) return null;
  const nom = m[1];
  let param = m[2] ? +m[2] : null;
  if ((nom === 'classeur' || nom === 'carte') && !param) param = 1;
  if (nom === 'classeur') param = clamp(param, 1, nbPages());
  if (nom === 'carte') param = clamp(param, 1, cartes.length);
  return { nom: nom, param: param, q: new URLSearchParams(m[3] || '') };
}

export function adresse(r) {
  const q = r.q.toString();
  return '#/' + r.nom + (r.param ? '/' + r.param : '') + (q ? '?' + q : '');
}

export function remplacerAdresse(h) { history.replaceState(null, '', h); etat.route = lireHash(); }

export function ecrireQuery(cle, actif) {
  const r = lireHash(); if (!r) return;
  if (actif) r.q.set(cle, '1'); else r.q.delete(cle);
  remplacerAdresse(adresse(r));
}
