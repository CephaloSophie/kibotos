/* =============================================================================
 * NAVIGATION · nav-model.ts — Le catalogue des rubriques (PUR, sans Angular).
 * -----------------------------------------------------------------------------
 * Le menu, la page d'Accueil et la recherche lisent UNE seule description :
 * `navigation.catalog.json`. Ajouter une rubrique, une entrée ou une
 * sous-entrée = quelques lignes de JSON ; rien d'autre à modifier.
 *
 *   rubrique (section) ─┬─ entrée (item : une page)
 *                       │    └─ sous-entrées (children : onglet, vue filtrée,
 *                       │       action « créer… » — souvent cachées DANS la page)
 *                       └─ …
 *
 * Ce module : types, VALIDATION du catalogue (identifiants uniques, chemins,
 * couleurs — testée contre les vraies routes de l'application), mise à plat
 * pour la recherche, et l'entrée ACTIVE d'une URL (la plus précise gagne :
 * `/capacity/simulator` n'allume pas « Capacité et limites »).
 *
 * Catalogue version 2 (rétrocompatible : un catalogue v1 reste
 * valide) — libellés COURTS (`shortLabel` : pastilles, volet du rail, boutons
 * « Créer »), raccourcis clavier `G` + lettre (`shortcut`), actions « créer »
 * SORTIES de l'arbre (`menuChildren`, `createEntries`), compteurs calculés
 * (`catalogStats`) et table des raccourcis (`shortcutMap`).
 * Testé par `backoffice/front/test/navigation.test.ts`.
 * ========================================================================== */

export type NavKind = 'page' | 'tab' | 'view' | 'action';

/** Sous-entrée : un onglet, une vue filtrée ou une action, atteignable par un lien. */
export interface NavChild {
  id: string;
  label: string;
  path: string;
  /** Paramètres de requête (vue filtrée, onglet) ; valeur vide = paramètre présent mais vide. */
  query?: Record<string, string>;
  kind?: Exclude<NavKind, 'page'>;
  /** Libellé court (≤ 16) : sous sa page, puces, boutons « Créer » (« Offre »). */
  shortLabel?: string;
  /** Raccourci « g x » (G puis la lettre). */
  shortcut?: string;
  description?: string;
  tags?: string[];
  icon?: string;
}

/** Entrée du menu : une page. */
export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: string;
  description?: string;
  tags?: string[];
  /** Vrai : actif seulement sur ce chemin exact (pas sur ses sous-chemins). */
  exact?: boolean;
  /** Autres débuts de chemin qui appartiennent à cette entrée (ex. `/matches` pour le monitoring). */
  aliases?: string[];
  /** `false` : présent dans la recherche et l'Accueil, absent du menu latéral. */
  menu?: boolean;
  /** Libellé court (≤ 16). */
  shortLabel?: string;
  /** Raccourci « g x » (G puis la lettre). */
  shortcut?: string;
  children?: NavChild[];
  /** Droit exigé pour voir cette page ; absent : toute l'équipe. */
  permission?: string;
}

export interface NavSection {
  id: string;
  label: string;
  icon: string;
  /** Couleur d'accent (Accueil, puces) : hexadécimal ou `var(--…)`. */
  color?: string;
  /** Libellé court (≤ 14) : pastilles de recherche, volet du rail, fil étroit. */
  shortLabel?: string;
  description?: string;
  items: NavItem[];
}

export interface NavCatalog {
  version: number;
  /** Raccourcis par défaut de l'Accueil (identifiants d'entrées ou de sous-entrées). */
  quickActions: string[];
  sections: NavSection[];
}

/** Ligne à plat : ce que la recherche, les récents et les raccourcis manipulent. */
export interface NavEntry {
  id: string;
  label: string;
  path: string;
  query: Record<string, string> | null;
  kind: NavKind;
  icon: string;
  description: string;
  tags: string[];
  sectionId: string;
  sectionLabel: string;
  sectionColor: string;
  /** Entrée parente (pour une sous-entrée), sinon `null`. */
  parentId: string | null;
  parentLabel: string | null;
  /** Visible dans le menu latéral. */
  inMenu: boolean;
  /** Libellé court (repli : `label`). */
  shortLabel: string;
  sectionShortLabel: string;
  sectionIcon: string;
  /** Raccourci normalisé « g x », sinon `null`. */
  shortcut: string | null;
  /** Pour une page : ses actions « créer » ; vide sinon. */
  actionIds: string[];
}

const ID = /^[a-z0-9][a-z0-9.-]*$/;
/** Bornes des libellés courts. */
export const SHORT_LABEL_MAX = { section: 14, entry: 16 } as const;
/** Au plus 3 actions « créer » sur une page (au-delà, un mini-menu ne suffit plus). */
export const MAX_ACTIONS_PER_ITEM = 3;
/** Identifiant réservé : le groupe « Mes favoris » du menu. */
export const FAVORITES_GROUP_ID = 'favorites';
const SHORTCUT = /^g [a-z]$/;

/** Raccourci normalisé (« G T » → « g t »), sans contrôle. */
export const normalizeShortcut = (raw: string): string => raw.trim().toLowerCase().replace(/\s+/g, ' ');
const PATH = /^\/[a-z0-9/-]*$/;
const COLOR = /^(#[0-9a-fA-F]{3,8}|var\(--[a-z0-9-]+\))$/;

/**
 * Problèmes d'un catalogue (vide = valide). `knownRoutes` (facultatif) :
 * motifs de routes de l'application (`users/:id`…) — chaque chemin du
 * catalogue doit en désigner une, pour qu'aucune entrée ne mène nulle part.
 * `knownIcons` (facultatif) : noms d'icônes disponibles.
 */
export function validateCatalog(catalog: NavCatalog, opts: { knownRoutes?: string[]; knownIcons?: string[] } = {}): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const seen = (id: string, where: string) => {
    if (!ID.test(id)) problems.push(`${where} : identifiant « ${id} » invalide (minuscules, chiffres, « . » et « - »)`);
    if (ids.has(id)) problems.push(`${where} : identifiant « ${id} » en double`);
    ids.add(id);
  };
  const route = (path: string, where: string) => {
    if (!PATH.test(path)) { problems.push(`${where} : chemin « ${path} » invalide`); return; }
    if (opts.knownRoutes && !routeExists(path, opts.knownRoutes)) problems.push(`${where} : aucune route pour « ${path} »`);
  };
  const icon = (name: string | undefined, where: string) => {
    if (name && opts.knownIcons && !opts.knownIcons.includes(name)) problems.push(`${where} : icône « ${name} » inconnue`);
  };
  const shortcuts = new Map<string, string>();
  const shortLabel = (value: string | undefined, max: number, where: string) => {
    if (value === undefined) return;
    if (!value.trim()) problems.push(`${where} : libellé court vide`);
    else if ([...value].length > max) problems.push(`${where} : libellé court « ${value} » trop long (${[...value].length} > ${max})`);
  };
  const shortcut = (value: string | undefined, where: string) => {
    if (value === undefined) return;
    const key = normalizeShortcut(value);
    if (/^g [1-9]$/.test(key)) problems.push(`${where} : raccourci « ${value} » réservé aux favoris (G 1…9)`);
    else if (key === 'g ?') problems.push(`${where} : raccourci « ${value} » interdit`);
    else if (!SHORTCUT.test(key)) problems.push(`${where} : raccourci « ${value} » invalide (attendu « g » + une lettre)`);
    else if (shortcuts.has(key)) problems.push(`${where} : raccourci « ${value} » en double (déjà ${shortcuts.get(key)})`);
    else shortcuts.set(key, where);
  };
  if (!Array.isArray(catalog.sections) || catalog.sections.length === 0) problems.push('aucune rubrique');
  const sectionIds = new Set<string>();
  for (const section of catalog.sections ?? []) {
    const where = `rubrique ${section.id}`;
    if (sectionIds.has(section.id)) problems.push(`${where} : en double`);
    sectionIds.add(section.id);
    if (section.id === FAVORITES_GROUP_ID) problems.push(`${where} : identifiant « ${FAVORITES_GROUP_ID} » réservé (groupe des favoris du menu)`);
    if (!section.label?.trim()) problems.push(`${where} : libellé vide`);
    shortLabel(section.shortLabel, SHORT_LABEL_MAX.section, where);
    if (section.color && !COLOR.test(section.color)) problems.push(`${where} : couleur « ${section.color} » invalide`);
    icon(section.icon, where);
    if (!section.items?.length) problems.push(`${where} : aucune entrée`);
    for (const item of section.items ?? []) {
      const w = `${where} › ${item.id}`;
      seen(item.id, w);
      if (!item.label?.trim()) problems.push(`${w} : libellé vide`);
      route(item.path, w);
      icon(item.icon, w);
      shortLabel(item.shortLabel, SHORT_LABEL_MAX.entry, w);
      shortcut(item.shortcut, w);
      const actions = (item.children ?? []).filter((c) => c.kind === 'action').length;
      if (actions > MAX_ACTIONS_PER_ITEM) problems.push(`${w} : ${actions} actions « créer » (au plus ${MAX_ACTIONS_PER_ITEM})`);
      for (const alias of item.aliases ?? []) if (!PATH.test(alias)) problems.push(`${w} : alias « ${alias} » invalide`);
      for (const child of item.children ?? []) {
        const wc = `${w} › ${child.id}`;
        seen(child.id, wc);
        if (!child.label?.trim()) problems.push(`${wc} : libellé vide`);
        route(child.path, wc);
        icon(child.icon, wc);
        shortLabel(child.shortLabel, SHORT_LABEL_MAX.entry, wc);
        shortcut(child.shortcut, wc);
        if (!child.id.startsWith(`${item.id}.`)) problems.push(`${wc} : l'identifiant doit commencer par « ${item.id}. »`);
      }
    }
  }
  for (const id of catalog.quickActions ?? []) if (!ids.has(id)) problems.push(`raccourci « ${id} » inconnu`);
  return problems;
}

/** Le catalogue d'un membre : les pages que son rôle ouvre, sans rubrique vide ni raccourci mort. */
export function catalogFor(catalog: NavCatalog, can: (permission: string) => boolean): NavCatalog {
  const sections = catalog.sections
    .map((s) => ({ ...s, items: s.items.filter((i) => !i.permission || can(i.permission)) }))
    .filter((s) => s.items.length > 0);
  const ids = new Set(sections.flatMap((s) => s.items.flatMap((i) => [i.id, ...(i.children ?? []).map((c) => c.id)])));
  return { ...catalog, sections, quickActions: catalog.quickActions.filter((id) => ids.has(id)) };
}

/** Vrai si `path` désigne une route (`users/:id` accepte `/users/42`). */
export function routeExists(path: string, knownRoutes: string[]): boolean {
  const parts = path.replace(/^\//, '').split('/').filter(Boolean);
  return knownRoutes.some((pattern) => {
    const p = pattern.split('/').filter(Boolean);
    return p.length === parts.length && p.every((seg, i) => seg.startsWith(':') || seg === parts[i]);
  });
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

/** Une URL découpée (chemin sans barre finale, paramètres de requête). */
export function parseUrl(url: string): { path: string; query: Record<string, string> } {
  const [rawPath = '/', rawQuery = ''] = url.split('#')[0]!.split('?');
  const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
  const query: Record<string, string> = {};
  for (const pair of rawQuery.split('&')) {
    if (!pair) continue;
    const [k, v = ''] = pair.split('=');
    try { query[decodeURIComponent(k!)] = decodeURIComponent(v.replace(/\+/g, ' ')); } catch { /* paramètre illisible : ignoré */ }
  }
  return { path, query };
}

const startsWithPath = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

/**
 * Entrée (ou sous-entrée) correspondant à une URL : la plus PRÉCISE gagne.
 * Une sous-entrée à paramètres ne s'allume que si tous ses paramètres sont
 * présents avec la même valeur. `null` si l'URL n'est pas au catalogue.
 */
export function activeEntryFor(url: string, catalog: NavCatalog): { itemId: string; childId: string | null; sectionId: string } | null {
  const { path, query } = parseUrl(url);
  let best: { itemId: string; childId: string | null; sectionId: string; score: number } | null = null;
  const consider = (score: number, itemId: string, childId: string | null, sectionId: string) => {
    if (!best || score > best.score) best = { itemId, childId, sectionId, score };
  };
  for (const section of catalog.sections) {
    for (const item of section.items) {
      const prefixes = [item.path, ...(item.aliases ?? [])];
      for (const prefix of prefixes) {
        const matches = item.exact ? path === prefix : startsWithPath(path, prefix);
        if (matches) consider(prefix.length * 10, item.id, null, section.id);
      }
      for (const child of item.children ?? []) {
        if (!startsWithPath(path, child.path)) continue;
        const q = child.query ?? {};
        const keys = Object.keys(q);
        if (!keys.every((k) => (query[k] ?? '') === q[k])) continue;
        // Plus de paramètres concordants ⇒ plus précis ; un chemin plus long aussi.
        consider(child.path.length * 10 + keys.length * 3 + 1, item.id, child.id, section.id);
      }
    }
  }
  if (!best) return null;
  const { itemId, childId, sectionId } = best;
  return { itemId, childId, sectionId };
}

/** Raccourcis par défaut existants (les identifiants inconnus sont ignorés). */
export function quickActionEntries(catalog: NavCatalog, entries: NavEntry[] = flattenCatalog(catalog)): NavEntry[] {
  const byId = new Map(entries.map((e) => [e.id, e]));
  return catalog.quickActions.map((id) => byId.get(id)).filter((e): e is NavEntry => !!e);
}

/* ── Actions « créer », raccourcis, compteurs ─────────────────── */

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
