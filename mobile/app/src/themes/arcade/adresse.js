/** L'adresse : la lire, l'écrire, et l'écran où elle mène. */
import { BY, pages } from './donnees.js';

export function parse() {
  const h = location.hash.replace(/^#\/?/, '');
  const i = h.indexOf('?');
  const path = i < 0 ? h : h.slice(0, i);
  const qs = i < 0 ? '' : h.slice(i + 1);
  const parts = path.split('/').filter(Boolean);
  const q = {};
  new URLSearchParams(qs).forEach(function (v, k) { q[k] = v; });
  const r = { name: parts[0] || '', parts: parts, q: q };
  if (['accueil', 'series', 'classeurs', 'cartes', 'ajout'].indexOf(r.name) >= 0) return r;
  if (r.name === 'classeur') {
    const n = parseInt(parts[1] || '1', 10);
    r.page = isNaN(n) ? 1 : Math.min(pages(), Math.max(1, n));
    return r;
  }
  if (r.name === 'carte') {
    const c = parseInt(parts[1], 10);
    if (BY.has(c)) { r.card = c; return r; }
  }
  return null;
}

export function hashOf(r, q) {
  const path = '#/' + r.name + (r.name === 'classeur' ? '/' + r.page : r.name === 'carte' ? '/' + r.card : '');
  const qs = Object.keys(q || {}).filter(function (k) { return q[k] !== undefined && q[k] !== null && q[k] !== ''; })
    .map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&');
  return path + (qs ? '?' + qs : '');
}

export const depth = function () { return (history.state && history.state.d) || 0; };

export function go(hash, extra) {
  history.pushState(Object.assign({ d: depth() + 1 }, extra || {}), '', hash);
  suivreAdresse();
}

export function replace(hash) {
  history.replaceState(history.state, '', hash);
  suivreAdresse();
}

/** L'écran affiché. */
export let cur = null;
export function poserEcran(r) { cur = r; }

// L'adresse s'écrit ici ; le routeur, inscrit, la suit.
let routeur = null;
export function brancherRouteur(route) { routeur = route; }
export function suivreAdresse() { routeur(); }
export function setFlag(flag, on) {
  const q = Object.assign({}, cur.q);
  if (on) { q[flag] = '1'; go(hashOf(cur, q), { overlay: flag }); return; }
  delete q[flag];
  if (history.state && history.state.overlay === flag) history.back();
  else replace(hashOf(cur, q));
}
/** Referme un panneau, puis agit : l'historique recule plus tard que l'appel, et remettrait l'ancienne page. */
export function fermerPuis(flag, suite) {
  const recule = history.state && history.state.overlay === flag;
  if (recule) window.addEventListener('popstate', suite, { once: true });
  setFlag(flag, false);
  if (!recule) suite();
}
