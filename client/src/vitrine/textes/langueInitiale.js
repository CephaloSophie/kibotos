import { LANGUES } from './index.js';

/** La langue demandée dans l'adresse, sinon celle gardée ici, sinon celle du navigateur. */
export function langueInitiale() {
  try {
    const param = new URLSearchParams(window.location.search).get('lang');
    if (LANGUES.includes(param)) return param;
    const gardee = window.localStorage.getItem('kb.vitrine.langue');
    if (LANGUES.includes(gardee)) return gardee;
  } catch { /* stockage refusé : la langue du navigateur décide */ }
  const nav = (navigator.languages?.[0] || navigator.language || 'fr').toLowerCase();
  return nav.startsWith('fr') ? 'fr' : 'en';
}
