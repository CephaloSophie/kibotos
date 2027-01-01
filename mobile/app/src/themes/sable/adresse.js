/** L'adresse : la lire, l'écrire, sans changer d'écran. */

export function lireAdresse() {
  let h = location.hash.replace(/^#/, '');
  try { h = decodeURIComponent(h); } catch (e) { /* adresse mal formée : on garde telle quelle */ }
  const i = h.indexOf('?');
  const chemin = i >= 0 ? h.slice(0, i) : h, qs = i >= 0 ? h.slice(i + 1) : '';
  return { parts: chemin.split('/').filter(Boolean), q: new URLSearchParams(qs) };
}

export function remplacer(hash) { history.replaceState(null, '', hash); }

export function poserQuery(cle, val) {
  const a = lireAdresse();
  if (val) a.q.set(cle, '1'); else a.q.delete(cle);
  const s = a.q.toString();
  remplacer('#/' + a.parts.join('/') + (s ? '?' + s : ''));
}

// L'adresse ne change pas quand on y est déjà : le routeur, inscrit ici, redessine.
let routeur = null;
export function brancherRouteur(route) { routeur = route; }
export function suivreAdresse() { routeur(); }
