/** L'adresse : la lire, l'écrire, y aller. */

export const TITLES = { accueil: 'Accueil', series: 'Mes séries', classeurs: 'Mes classeurs', classeur: 'Classeur', cartes: 'Mes cartes', carte: 'Fiche carte', ajout: 'Ajouter des cartes' };

export function parse() {
  const h = location.hash.replace(/^#\/?/, '');
  const i = h.indexOf('?');
  const path = (i < 0 ? h : h.slice(0, i)).split('/').filter(Boolean);
  return { name: path[0] || '', arg: path[1], q: new URLSearchParams(i < 0 ? '' : h.slice(i + 1)) };
}

export const setHash = (h) => { if (location.hash !== h) history.replaceState(null, '', h); };

// L'adresse ne change pas quand on y est déjà : le routeur, inscrit ici, redessine.
let suivre = null;
export const brancherRouteur = (route) => { suivre = route; };
export const go = (h) => { if (location.hash === h) suivre(); else location.hash = h; };
