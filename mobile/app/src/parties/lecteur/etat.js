/** L'état de la lecture en cours, ce que le téléphone retient, le moteur natif. */
import { KB } from './reglages.js';

export let etat = null;
export function poserEtat(e) { etat = e; }

export function signaler(type, detail) {
  try { window.dispatchEvent(new CustomEvent('kb-lecteur', { detail: Object.assign({ type: type }, detail || {}) })); } catch (e) { /* rien */ }
}
export function lireRetenu(cle) { try { return localStorage.getItem(cle); } catch (x) { return null; } }
export function retenir(cle, valeur) { try { localStorage.setItem(cle, valeur); } catch (x) { /* navigation privée */ } }
export function plugin() { return KB.lecteur.natif(); }
/* Vérifier : la même caméra, sans rien ajouter (kb/verifier/).
   Pas de rideau, pas de question, pas de scan compté : la réponse s'affiche sous le viseur, qui
   cherche déjà la carte suivante. Toutes les séries du compte, pas seulement celle affichée. */
export function verifie(e) { return e.mode === 'verifier'; }
