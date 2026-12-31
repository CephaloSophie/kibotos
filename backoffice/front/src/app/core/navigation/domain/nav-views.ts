/* =============================================================================
 * NAVIGATION · nav-views.ts — Ce que montrent l'en-tête, le méga-menu et
 * l'Accueil (PUR).
 * -----------------------------------------------------------------------------
 * Les composants n'inventent rien : ils affichent ce que ces
 * fonctions calculent depuis le catalogue.
 *
 *   • `filterHits` / `filterSections` : le filtre du méga-menu « Toutes les
 *     rubriques » — même moteur que la recherche (`search()`), plus strict :
 *     si des entrées NOMMENT ce qui est tapé (mot entier du libellé ou des
 *     mots-clés ; début de mot à partir de 4 lettres), seules celles-là
 *     restent — « pub » ne laisse que Récompenses › Vidéo, pas les pages dont
 *     un mot-clé est « publier » ; sinon, les résultats proches du meilleur ;
 *   • `crumbTrail` : le fil d'Ariane par segments ;
 *   • `homeShortcuts` : favoris de l'Accueil (badge G 1…9) ou suggestions ;
 *   • `relativeTime` : « à l'instant », « il y a 3 min », « hier »…
 * ========================================================================== */
import { menuChildren, menuSections } from './catalog';
import type { NavCatalog, NavChild, NavEntry, NavItem, NavSection } from './nav-types';
import { parseQuery } from './search/search-query';
import { search, type SearchHit } from './search/search';
import { words } from './search/search-text';
import type { NavIndex } from './search/search-index';

/* ── Méga-menu ──────────────────────────────────────────────────────────── */

/** Résultats dont le score atteint au moins `ratio` du meilleur. */
export function relevantHits(hits: readonly SearchHit[], ratio = 0.5): SearchHit[] {
  const best = hits[0]?.score ?? 0;
  return hits.filter((h) => h.score >= best * ratio);
}

/** L'entrée NOMME-t-elle chaque mot cherché (mot entier ; début de mot dès 4 lettres) ? */
export function namesTokens(entry: NavEntry, tokens: readonly string[]): boolean {
  const vocab = new Set([entry.label, entry.shortLabel, ...entry.tags].flatMap((t) => words(t)));
  return tokens.every((t) => vocab.has(t) || (t.length >= 4 && [...vocab].some((w) => w.startsWith(t))));
}

/** Résultats retenus par le filtre du méga-menu (voir l'en-tête du module). */
export function filterHits(query: string, index: NavIndex): SearchHit[] {
  const hits = search(query, index, { limit: 200 });
  const tokens = parseQuery(query, index).tokens;
  const named = tokens.length ? hits.filter((h) => namesTokens(h.entry, tokens)) : [];
  return named.length ? named : relevantHits(hits);
}

export interface MegaItem { item: NavItem; children: NavChild[] }
export interface MegaColumn { section: NavSection; items: MegaItem[] }

/**
 * Colonnes du méga-menu. Sans filtre : toutes les rubriques, pages du menu et
 * leurs onglets / vues. Avec un filtre : seules les pages (et sous-entrées)
 * trouvées ; une page reste affichée si l'une de ses sous-entrées l'est.
 */
export function filterSections(catalog: NavCatalog, index: NavIndex, query: string): MegaColumn[] {
  const sections = menuSections(catalog);
  const all = (s: NavSection): MegaColumn => ({ section: s, items: s.items.map((item) => ({ item, children: menuChildren(item) })) });
  if (!query.trim()) return sections.map(all);
  const hits = filterHits(query, index);
  if (hits.length === 0) return [];
  const ids = new Set(hits.map((h) => h.entry.id));
  // Une action « créer » trouvée garde sa page (le « + » de la ligne y mène).
  const parents = new Set(hits.filter((h) => h.entry.kind === 'action' && h.entry.parentId).map((h) => h.entry.parentId!));
  const out: MegaColumn[] = [];
  for (const s of sections) {
    const items: MegaItem[] = [];
    for (const item of s.items) {
      const children = menuChildren(item).filter((c) => ids.has(c.id));
      if (ids.has(item.id) || parents.has(item.id) || children.length) items.push({ item, children });
    }
    if (items.length) out.push({ section: s, items });
  }
  return out;
}

/* ── Fil d'Ariane ───────────────────────────────────────────────────────── */

export interface CrumbTrail {
  sectionId: string;
  section: string;
  sectionShort: string;
  sectionIcon: string;
  color: string;
  item: NavEntry;
  child: NavEntry | null;
  /** L'entrée courante (la plus précise) : celle que l'étoile du fil ajoute aux favoris. */
  current: NavEntry;
}

/** Segments du fil d'Ariane de l'URL active ; `null` hors catalogue. */
export function crumbTrail(
  active: { itemId: string; childId: string | null; sectionId: string } | null,
  catalog: NavCatalog, byId: ReadonlyMap<string, NavEntry>,
): CrumbTrail | null {
  if (!active) return null;
  const section = catalog.sections.find((s) => s.id === active.sectionId);
  const item = byId.get(active.itemId);
  if (!section || !item) return null;
  const child = active.childId ? byId.get(active.childId) ?? null : null;
  return {
    sectionId: section.id, section: section.label, sectionShort: section.shortLabel ?? section.label, sectionIcon: section.icon,
    color: section.color ?? 'var(--primary)', item, child, current: child ?? item,
  };
}

/* ── Accueil ────────────────────────────────────────────────────────────── */

export interface HomeTile { entry: NavEntry; key: string | null }

/** Favoris (avec leur raccourci G 1…9) ; sans favori, les suggestions du catalogue. */
export function homeShortcuts(favorites: readonly NavEntry[], suggestions: readonly NavEntry[]): { mode: 'favorites' | 'suggestions'; tiles: HomeTile[] } {
  if (favorites.length) return { mode: 'favorites', tiles: favorites.map((entry, i) => ({ entry, key: i < 9 ? `G ${i + 1}` : null })) };
  return { mode: 'suggestions', tiles: suggestions.map((entry) => ({ entry, key: null })) };
}

/** Nom affiché d'une entrée dans une puce ou une tuile : « Messagerie › Support » pour une sous-entrée. */
export function chipLabel(entry: NavEntry): string {
  return entry.parentLabel && entry.kind !== 'action' ? `${entry.parentLabel} › ${entry.shortLabel}` : entry.label;
}

/** Temps écoulé lisible : « à l'instant », « il y a 3 min », « il y a 2 h », « hier », « il y a 4 j ». */
export function relativeTime(at: number, now = Date.now()): string {
  const sec = Math.round((now - at) / 1000);
  if (!Number.isFinite(sec) || sec < 45) return 'à l’instant';
  const min = Math.round(sec / 60);
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'hier' : `il y a ${d} j`;
}
