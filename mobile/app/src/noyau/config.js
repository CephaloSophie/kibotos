/** Ce que le noyau sait avant tout : sa version, son serveur, ses thèmes, et ce que le téléphone garde. */
import { version } from '../../package.json';

export { version as VERSION };
// Le serveur proposé à l'application installée, tant qu'on n'en a pas choisi
// un autre. Écrit par « npm run mobile:serveur -- <adresse> ».
const SERVEUR_PAR_DEFAUT = 'https://kibotos.cephalosophie.com';

export const THEMES = [
  { id: 'electrique', nom: 'Haute tension', matiere: 'Électrique', fond: '#0A0C0F', encre: '#EEF1F5', accent: '#FFD60A' },
  { id: 'plante', nom: 'L’herbier', matiere: 'Plante', fond: '#F4EDDB', encre: '#2F2418', accent: '#3E6837' },
  { id: 'mer', nom: 'Le grand large', matiere: 'Mer', fond: '#0B5A7E', encre: '#F3FBF9', accent: '#FF7A62' },
  { id: 'sable', nom: 'Les dunes', matiere: 'Sable', fond: '#F4ECDF', encre: '#2A1C12', accent: '#A8441D' },
  { id: 'feu', nom: 'La forge', matiere: 'Feu', fond: '#120C0A', encre: '#FBEEE2', accent: '#FF7A1F' },
  { id: 'craft', nom: 'L’atelier papier', matiere: 'Craft', fond: '#B48A5A', encre: '#221A14', accent: '#B0362B' },
  { id: 'arcade', nom: 'La borne', matiere: 'Arcade', fond: '#0C0A15', encre: '#F4F0FF', accent: '#FF5CCF' }
];
export const THEME_PAR_DEFAUT = 'mer';

export const CLE = { serveur: 'kb.serveur', jeton: 'kb.jeton', theme: 'kb.theme', serie: 'kb.serie.', niveau: 'kb.niveau.', accord: 'kb.lecteur.accord' };
export const natif = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());

export function lire(cle) { try { return localStorage.getItem(cle); } catch (e) { return null; } }
export function ecrire(cle, val) {
  try { if (val === null || val === undefined) localStorage.removeItem(cle); else localStorage.setItem(cle, val); } catch (e) { /* mode privé */ }
}

/* Racine de l'application, quelle que soit la page : index.html ou themes/<id>/index.html. */
export const script = document.currentScript;
export const RACINE = new URL('../', script ? script.src : location.href).href;

export function serveur() {
  if (!natif) return location.origin;
  return (lire(CLE.serveur) || SERVEUR_PAR_DEFAUT).replace(/\/+$/, '');
}
export function normaliserServeur(saisie) {
  let s = String(saisie || '').trim().replace(/\/+$/, '');
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
  try { const u = new URL(s); return u.origin; } catch (e) { return ''; }
}

export function themeCourant() {
  const id = lire(CLE.theme);
  return THEMES.some(function (t) { return t.id === id; }) ? id : null;
}
export function themeInfo(id) { return THEMES.find(function (t) { return t.id === id; }) || THEMES[0]; }
export function urlTheme(id, hash) { return RACINE + 'themes/' + id + '/index.html' + (hash || '#/accueil'); }
