import { lazy } from 'react';

const chargements = [];

/** Un écran dans son propre fichier : demandé quand on l'ouvre, ou d'avance par `preloadPages()`. */
function page(nom, charger) {
  const lire = () => charger().then((module) => ({ default: module[nom] }));
  chargements.push(charger);
  return lazy(lire);
}

export const PAGES = {
  Dashboard: page('Dashboard', () => import('../features/board/pages/Dashboard.jsx')),
  MySeries: page('MySeries', () => import('../features/series/pages/MySeries.jsx')),
  SeriesDetail: page('SeriesDetail', () => import('../features/series/pages/SeriesDetail.jsx')),
  Collection: page('Collection', () => import('../features/collection/pages/Collection.jsx')),
  SeriesList: page('SeriesList', () => import('../features/series/pages/SeriesList.jsx')),
  Duplicates: page('Duplicates', () => import('../features/collection/pages/Duplicates.jsx')),
  Tradebook: page('Tradebook', () => import('../features/tradebook/pages/Tradebook.jsx')),
  Inventory: page('Inventory', () => import('../features/inventory/pages/Inventory.jsx')),
  Movements: page('Movements', () => import('../features/movements/pages/Movements.jsx')),
  Favorites: page('Favorites', () => import('../features/favorites/pages/Favorites.jsx')),
  Batches: page('Batches', () => import('../features/batches/pages/Batches.jsx')),
  Import: page('Import', () => import('../features/imports/pages/Import.jsx')),
  Features: page('Features', () => import('../features/guide/pages/Features.jsx')),
  Shop: page('Shop', () => import('../features/economy/pages/Shop.jsx')),
  Account: page('Account', () => import('../features/account/pages/Account.jsx')),
  Welcome: page('Welcome', () => import('../features/account/pages/Welcome.jsx')),
};

const auRepos = window.requestIdleCallback ?? ((suite) => setTimeout(suite, 300));

/** Une fois le premier écran affiché, les autres arrivent un par un : passer de l'un à l'autre n'attend plus rien. */
export function preloadPages() {
  const reste = [...chargements];
  const suivant = () => {
    const charger = reste.shift();
    if (charger) charger().then(() => auRepos(suivant), () => {});
  };
  auRepos(suivant);
}

const RECHARGE = 'kibotos.recharge';

/**
 * Après une mise en ligne, les fichiers d'écran d'une page restée ouverte
 * n'existent plus : on la recharge, une seule fois par minute, pour ne jamais
 * tourner en rond si le serveur ne répond plus.
 */
export function reloadWhenOutdated() {
  window.addEventListener('vite:preloadError', (event) => {
    const derniere = Number(sessionStorage.getItem(RECHARGE)) || 0;
    if (Date.now() - derniere < 60_000) return;
    event.preventDefault();
    sessionStorage.setItem(RECHARGE, String(Date.now()));
    window.location.reload();
  });
}
