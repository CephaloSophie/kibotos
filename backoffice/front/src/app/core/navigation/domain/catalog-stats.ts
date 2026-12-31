/**
 * Les compteurs affichés par l'Accueil et le méga-menu : calculés, jamais écrits à la main.
 */
import { itemActions, menuChildren } from './catalog';
import type { NavCatalog, NavSection } from './nav-types';

export interface CatalogStats { sections: number; pages: number; menuPages: number; tabsAndViews: number; actions: number }

/** Compteurs affichés (Accueil, méga-menu) : calculés, jamais écrits à la main. */
export function catalogStats(catalog: NavCatalog): CatalogStats {
  let pages = 0, menuPages = 0, tabsAndViews = 0, actions = 0;
  for (const s of catalog.sections) {
    for (const item of s.items) {
      pages++;
      if (item.menu !== false) menuPages++;
      actions += itemActions(item).length;
      tabsAndViews += menuChildren(item).length;
    }
  }
  return { sections: catalog.sections.length, pages, menuPages, tabsAndViews, actions };
}

/** Compteurs d'UNE rubrique (cartes du plan de l'Accueil). */
export function sectionStats(section: NavSection): { pages: number; tabsAndViews: number; actions: number } {
  let tabsAndViews = 0, actions = 0;
  for (const item of section.items) { tabsAndViews += menuChildren(item).length; actions += itemActions(item).length; }
  return { pages: section.items.length, tabsAndViews, actions };
}
