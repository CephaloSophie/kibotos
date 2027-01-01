/** L'adresse : la lire, l'écrire, et l'écran où elle mène. */
import { clamp } from './outils.js';
import { byIndex, nbPages, state } from './donnees.js';

const ROUTES = ['accueil', 'series', 'classeurs', 'classeur', 'cartes', 'carte', 'ajout'];

export function lire() {
  const h = location.hash.replace(/^#\/?/, '');
  const i = h.indexOf('?');
  const chemin = i < 0 ? h : h.slice(0, i), qs = i < 0 ? '' : h.slice(i + 1);
  const parts = chemin.split('/');
  const nom = parts[0], arg = parts[1];
  if (ROUTES.indexOf(nom) < 0) return null;
  const r = { nom: nom, q: new URLSearchParams(qs) };
  if (nom === 'classeur') { const n = parseInt(arg, 10); r.page = clamp(isNaN(n) ? state.page : n, 1, nbPages()); }
  if (nom === 'carte') { const c = parseInt(arg, 10); if (!byIndex.has(c)) return null; r.carte = c; }
  return r;
}

function base() { return location.hash.split('?')[0]; }

export function poserQuery(cle, on) {
  const h = location.hash, i = h.indexOf('?');
  const q = new URLSearchParams(i < 0 ? '' : h.slice(i + 1));
  if (on) q.set(cle, '1'); else q.delete(cle);
  const s = q.toString();
  history.replaceState(null, '', base() + (s ? '?' + s : ''));
  const r = lire();
  if (r) routeur.synchroniser(r, true);
}

/** L'écran affiché : sa clé (une fiche par carte) et son nom. */
export let vueCle = null, vueNom = null;
export function poserVue(cle, nom) { vueCle = cle; vueNom = nom; }

// Les vues écrivent l'adresse ; le routeur, qui les connaît toutes, s'inscrit ici pour la suivre.
let routeur = null;
export function brancherRouteur(r) { routeur = r; }

export function rafraichir() {
  if (!vueNom) return;
  const y = window.scrollY;
  let r = lire() || { nom: vueNom, q: new URLSearchParams() };
  if (r.nom === 'ajout') r = { nom: vueNom, q: new URLSearchParams(), page: state.page, carte: +(vueCle.split('/')[1] || 0) };
  routeur.afficherVue(r, false);
  window.scrollTo(0, y);
}
