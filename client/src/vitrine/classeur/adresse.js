import { ANCRES } from './ordre.js';

/** La page demandée par l'adresse : son ancre, ou la page 0 quand on vient de l'application. */
export function pageDepuisAdresse() {
  const ancre = decodeURIComponent(window.location.hash.replace(/^#/, ''));
  const trouve = Object.entries(ANCRES).find(([, a]) => a && a === ancre);
  if (trouve) return trouve[0];
  const p = new URLSearchParams(window.location.search);
  if (p.get('suite') || p.get('expiree')) return 'p0';
  return 'couverture';
}

/** L'adresse suit la page affichée, sans rien ajouter à l'historique. */
export function ecrireAdresse(page) {
  const { pathname, search } = window.location;
  const ancre = ANCRES[page];
  window.history.replaceState(null, '', `${pathname}${search}${ancre ? `#${ancre}` : ''}`);
}
