/** Ce qu'un objectif change sur une carte. */
import { esc, icon } from './outils.js';
import { BUT } from './donnees.js';

/** L'objectif, sa mesure en un filet de métal, et le moyen d'en changer. Rien si la série n'en propose pas. */
export function butHTML(avecPart) {
  if (!BUT.liste().length) return '';
  const a = BUT.actif(), part = `${Math.floor(a.pct)} %`;
  return `<button type="button" class="but" data-kb="objectifs" aria-haspopup="dialog" aria-label="Objectif : ${esc(a.nom)}, ${part}. En changer" style="--p:${a.pct}%">
    <span class="but-t">${esc(a.nom)}${avecPart ? `<span class="but-sep"> · </span><b>${part}</b>` : ''}</span>${icon('i-suiv')}</button>`;
}
/** « + Reverse » au coin d'une carte qu'on a déjà, tant qu'un tirage de l'objectif lui manque. */
export function tirageFroid(c) {
  const m = BUT.manque(c);
  if (!m.length) return '';
  const mots = `À trouver : ${esc(m.join(', '))}`;
  return `<span class="tirage-froid" data-kb-manque="${c.index}" role="img" title="${mots}" aria-label="${mots}">+<b>${m.length > 1 ? `${m.length} tirages` : esc(m[0])}</b></span>`;
}
