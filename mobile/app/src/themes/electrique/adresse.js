/** L'adresse : la lire, l'écrire, et l'écran où elle mène. */
import { byIdx, pages, state } from './donnees.js';

const ROUTES = ['accueil', 'series', 'classeurs', 'classeur', 'cartes', 'carte', 'ajout'];

export const cur = { key: null, name: null };

export function parse() {
  const raw = location.hash.replace(/^#\/?/, '');
  const qi = raw.indexOf('?');
  const path = qi >= 0 ? raw.slice(0, qi) : raw;
  const params = new URLSearchParams(qi >= 0 ? raw.slice(qi + 1) : '');
  const parts = path.split('/').filter(Boolean);
  const name = parts[0] || '';
  let arg = parts[1];
  if (!ROUTES.includes(name)) return null;
  if (name === 'classeur') {
    let n = parseInt(arg, 10);
    if (!(n >= 1)) n = state.page || 1;
    arg = Math.min(pages(), Math.max(1, n));
  } else if (name === 'carte') {
    const n = parseInt(arg, 10);
    if (!byIdx.has(n)) return null;
    arg = n;
  } else arg = undefined;
  return { name, arg, params };
}

export function setParam(k, v) {
  const raw = location.hash.replace(/^#/, '');
  const qi = raw.indexOf('?');
  const path = qi >= 0 ? raw.slice(0, qi) : raw;
  const p = new URLSearchParams(qi >= 0 ? raw.slice(qi + 1) : '');
  if (v == null) p.delete(k); else p.set(k, v);
  const q = p.toString();
  history.replaceState(null, '', '#' + path + (q ? '?' + q : ''));
}
