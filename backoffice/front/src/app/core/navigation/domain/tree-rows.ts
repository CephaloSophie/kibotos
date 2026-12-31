import { menuChildren } from './catalog';
import type { NavItem, NavSection } from './nav-types';
import type { TreeRow } from './tree-keys';

/** Ce que l'arbre montre à un instant donné. */
export interface TreeState {
  /** Les pages d'une seule rubrique (volet du rail), sinon `null`. */
  only: NavSection | null;
  sections: NavSection[];
  favorites: { id: string; label: string }[];
  favoritesOpen: boolean;
  isSectionOpen(id: string): boolean;
  isItemOpen(id: string): boolean;
}

/**
 * Les lignes de l'arbre, à plat, dans l'ordre d'affichage : c'est ce que le
 * clavier parcourt. `all` : comme si tout était déplié (frappe directe).
 */
export function treeRows(state: TreeState, all = false): TreeRow[] {
  const rows: TreeRow[] = [];
  const leaf = (id: string, level: number, parentId: string | null, label: string) =>
    rows.push({ id, level, expandable: false, expanded: false, parentId, label });
  const pushItem = (item: NavItem, level: number, parentId: string | null) => {
    const subs = menuChildren(item);
    const open = subs.length > 0 && (all || state.isItemOpen(item.id));
    rows.push({ id: `item:${item.id}`, level, expandable: subs.length > 0, expanded: open, parentId, label: item.label });
    if (open) for (const sub of subs) leaf(`sub:${sub.id}`, level + 1, `item:${item.id}`, sub.shortLabel ?? sub.label);
  };

  if (state.only) {
    for (const item of state.only.items) pushItem(item, 1, null);
    return rows;
  }
  rows.push({ id: 'fav', level: 1, expandable: true, expanded: state.favoritesOpen, parentId: null, label: 'Mes favoris' });
  if (state.favoritesOpen) for (const favorite of state.favorites) leaf(`fav:${favorite.id}`, 2, 'fav', favorite.label);
  for (const section of state.sections) {
    const open = all || state.isSectionOpen(section.id);
    rows.push({ id: `sec:${section.id}`, level: 1, expandable: true, expanded: open, parentId: null, label: section.label });
    if (open) for (const item of section.items) pushItem(item, 2, `sec:${section.id}`);
  }
  return rows;
}

/** Les lignes à déplier pour qu'une autre soit visible, de la plus haute à la plus proche. */
export function ancestorsOf(rows: TreeRow[], key: string): string[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const chain: string[] = [];
  for (let row = byId.get(key); row?.parentId; row = byId.get(row.parentId)) chain.unshift(row.parentId);
  return chain;
}
