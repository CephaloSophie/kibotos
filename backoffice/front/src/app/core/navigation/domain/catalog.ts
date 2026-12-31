/**
 * Ce que le menu, l'Accueil et la recherche lisent du catalogue. Ajouter une rubrique,
 * une entrée ou une sous-entrée, c'est quelques lignes de JSON et rien d'autre.
 */
import type { NavCatalog, NavChild, NavEntry, NavItem, NavSection } from './nav-types';

/** Raccourci normalisé (« G T » → « g t »), sans contrôle. */
export const normalizeShortcut = (raw: string): string => raw.trim().toLowerCase().replace(/\s+/g, ' ');

/** Le catalogue d'un membre : les pages que son rôle ouvre, sans rubrique vide ni raccourci mort. */
export function catalogFor(catalog: NavCatalog, can: (permission: string) => boolean): NavCatalog {
  const sections = catalog.sections
    .map((s) => ({ ...s, items: s.items.filter((i) => !i.permission || can(i.permission)) }))
    .filter((s) => s.items.length > 0);
  const ids = new Set(sections.flatMap((s) => s.items.flatMap((i) => [i.id, ...(i.children ?? []).map((c) => c.id)])));
  return { ...catalog, sections, quickActions: catalog.quickActions.filter((id) => ids.has(id)) };
}

/** Toutes les entrées et sous-entrées, à plat, dans l'ordre du catalogue. */
export function flattenCatalog(catalog: NavCatalog): NavEntry[] {
  const out: NavEntry[] = [];
  for (const section of catalog.sections) {
    const color = section.color ?? 'var(--primary)';
    const sec = { sectionId: section.id, sectionLabel: section.label, sectionColor: color, sectionShortLabel: section.shortLabel ?? section.label, sectionIcon: section.icon };
    for (const item of section.items) {
      const inMenu = item.menu !== false;
      out.push({
        id: item.id, label: item.label, path: item.path, query: null, kind: 'page', icon: item.icon,
        description: item.description ?? '', tags: item.tags ?? [], ...sec,
        parentId: null, parentLabel: null, inMenu,
        shortLabel: item.shortLabel ?? item.label, shortcut: item.shortcut ? normalizeShortcut(item.shortcut) : null,
        actionIds: itemActions(item).map((c) => c.id),
      });
      for (const child of item.children ?? []) {
        out.push({
          id: child.id, label: child.label, path: child.path, query: child.query ?? null, kind: child.kind ?? 'view',
          icon: child.icon ?? (child.kind === 'action' ? 'plus' : item.icon),
          description: child.description ?? '', tags: child.tags ?? [], ...sec,
          parentId: item.id, parentLabel: item.label, inMenu,
          shortLabel: child.shortLabel ?? child.label, shortcut: child.shortcut ? normalizeShortcut(child.shortcut) : null,
          actionIds: [],
        });
      }
    }
  }
  return out;
}

/** Raccourcis par défaut existants (les identifiants inconnus sont ignorés). */
export function quickActionEntries(catalog: NavCatalog, entries: NavEntry[] = flattenCatalog(catalog)): NavEntry[] {
  const byId = new Map(entries.map((e) => [e.id, e]));
  return catalog.quickActions.map((id) => byId.get(id)).filter((e): e is NavEntry => !!e);
}

/** Sous-entrées affichées SOUS la page dans l'arbre (onglets et vues ; les actions en sortent). */
export function menuChildren(item: NavItem): NavChild[] {
  return (item.children ?? []).filter((c) => c.kind !== 'action');
}

/** Actions « créer » d'une page (bouton « + » de sa ligne). */
export function itemActions(item: NavItem): NavChild[] {
  return (item.children ?? []).filter((c) => c.kind === 'action');
}

/** Pages visibles dans le menu latéral, par rubrique (les rubriques vides sont retirées). */
export function menuSections(catalog: NavCatalog): NavSection[] {
  return catalog.sections
    .map((s) => ({ ...s, items: s.items.filter((i) => i.menu !== false) }))
    .filter((s) => s.items.length > 0);
}

export interface CreateGroup { section: NavSection; actions: NavEntry[] }

/** Actions « créer » groupées par rubrique, dans l'ordre du catalogue (menu « Créer », Accueil). */
export function createEntries(catalog: NavCatalog, entries: NavEntry[] = flattenCatalog(catalog)): CreateGroup[] {
  return catalog.sections
    .map((section) => ({ section, actions: entries.filter((e) => e.sectionId === section.id && e.kind === 'action') }))
    .filter((g) => g.actions.length > 0);
}

/** Raccourcis « g x » → entrée (seulement ceux du catalogue ; G 1…9 sont les favoris). */
export function shortcutMap(entries: NavEntry[]): Map<string, NavEntry> {
  const map = new Map<string, NavEntry>();
  for (const e of entries) if (e.shortcut && !map.has(e.shortcut)) map.set(e.shortcut, e);
  return map;
}
