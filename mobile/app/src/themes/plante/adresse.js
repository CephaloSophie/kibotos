/** L'adresse : la lire, l'écrire, sans changer d'écran. */
import { etat } from './donnees.js';

export const ROUTES = { accueil: 'Accueil', series: 'Mes séries', classeurs: 'Mes classeurs', classeur: 'Classeur', cartes: 'Mes cartes', carte: 'Fiche', ajout: 'Récolte' };

export function lireAdresse() {
  const h = location.hash.replace(/^#\/?/, '');
  const i = h.indexOf('?');
  const chemin = i < 0 ? h : h.slice(0, i), qs = i < 0 ? '' : h.slice(i + 1);
  const parts = chemin.split('/').filter(Boolean);
  return { nom: parts[0] || '', arg: parts[1], q: new URLSearchParams(qs) };
}

export function majParam(cle, on) {
  const a = lireAdresse();
  if (!ROUTES[a.nom]) return;
  if (on) a.q.set(cle, '1'); else a.q.delete(cle);
  const base = '#/' + a.nom + (a.nom === 'classeur' ? '/' + etat.page : a.arg ? '/' + a.arg : '');
  const qs = a.q.toString();
  const cible = base + (qs ? '?' + qs : '');
  if (cible !== location.hash) history.replaceState(null, '', cible);
}
