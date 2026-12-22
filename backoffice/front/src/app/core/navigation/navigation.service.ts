/* =============================================================================
 * NAVIGATION · navigation.service.ts — État de la navigation (Angular).
 * -----------------------------------------------------------------------------
 * Une seule source : `navigation.catalog.json`, lu au démarrage, validé, mis
 * à plat et INDEXÉ une fois pour la recherche (aucun appel à l'API).
 *
 *   • entrée ACTIVE de l'URL courante (`activeEntryFor`) : le menu s'allume,
 *     sa rubrique s'ouvre ;
 *   • pages RÉCENTES (les 12 dernières, dédoublonnées) ;
 *   • FAVORIS ordonnés (24 au plus, `kb.bo.nav.pinned`), réordonnables,
 *     retrait annulable ; PRÉFÉRENCES (`kb.bo.nav.prefs` : mode des rubriques,
 *     densité, barre de favoris, plan de l'Accueil) ; rubriques ouvertes à la
 *     main (`kb.bo.nav.opened`, mode focalisé) ou repliées (`kb.bo.nav.folded`, mode
 *     « tout déplié ») ;
 *   • ouverture des surfaces : recherche de l'en-tête, méga-menu « Rubriques »,
 *     menu « Créer », aide des raccourcis, gestion des favoris, tiroir.
 *
 * Toutes les DÉCISIONS sont dans des modules purs testés (`nav-model`,
 * `nav-prefs`, `nav-views`) ; ce service ne fait que les brancher sur les
 * signaux et le stockage. Lectures et écritures de `localStorage` protégées :
 * une navigation privée ou un stockage plein ne cassent rien.
 * ========================================================================== */
import { Injectable, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import catalogJson from './navigation.catalog.json';
import {
  FAVORITES_GROUP_ID, activeEntryFor, catalogFor, catalogStats, parseUrl, createEntries, flattenCatalog, menuSections, quickActionEntries,
  shortcutMap, validateCatalog, type NavCatalog, type NavEntry, type NavSection,
} from './nav-model';
import { buildIndex, type NavIndex } from './nav-search';
import {
  FAVORITES_MAX, insertFavorite, isFavoritesGroupOpen, isSectionOpen, migratePrefs, moveFavorite, removeFavorite,
  sanitizeFavorites, toggleFavorite, toggleSectionState, type NavPrefs,
} from './nav-prefs';
import { chipLabel, crumbTrail } from './nav-views';
import { DialogService } from '../../shared/services/dialog.service';
import { UiService } from '../ui/ui.service';
import { AuthService } from '../auth/auth.service';

export interface RecentVisit { id: string; at: number }

const RECENT_KEY = 'kb.bo.nav.recent';
const PINNED_KEY = 'kb.bo.nav.pinned';
const FOLDED_KEY = 'kb.bo.nav.folded';
const OPENED_KEY = 'kb.bo.nav.opened';
const PREFS_KEY = 'kb.bo.nav.prefs';
const RECENT_MAX = 12;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* stockage indisponible : préférence non retenue */ }
}

const stringList = (raw: unknown): string[] => (Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : []);

/** Surfaces flottantes : une seule ouverte à la fois. */
export type NavSurface = 'mega' | 'create' | 'help' | 'manager' | 'search' | null;

@Injectable({ providedIn: 'root' })
export class NavigationService {
  private readonly router = inject(Router);
  private readonly dialog = inject(DialogService);
  private readonly ui = inject(UiService);
  private readonly auth = inject(AuthService);

  readonly catalog = catalogFor(catalogJson as NavCatalog, (p) => this.auth.can(p));
  readonly sections: NavSection[] = this.catalog.sections;
  /** Rubriques du menu latéral (pages `menu: false` retirées). */
  readonly menuSections: NavSection[] = menuSections(this.catalog);
  readonly entries: NavEntry[] = flattenCatalog(this.catalog);
  readonly index: NavIndex = buildIndex(this.entries, this.sections);
  private readonly byId = new Map(this.entries.map((e) => [e.id, e]));
  readonly stats = catalogStats(this.catalog);
  readonly createGroups = createEntries(this.catalog, this.entries);
  readonly shortcutMap = shortcutMap(this.entries);
  readonly quickActions = quickActionEntries(this.catalog, this.entries);

  /** URL courante (chemin + requête). */
  readonly url = signal(this.router.url || '/');
  readonly active = computed(() => activeEntryFor(this.url(), this.catalog));
  /** Identifiant de l'entrée la plus précise de l'URL (sous-entrée sinon page). */
  readonly activeId = computed(() => { const a = this.active(); return a ? a.childId ?? a.itemId : null; });
  readonly crumbs = computed(() => crumbTrail(this.active(), this.catalog, this.byId));

  readonly recents = signal<RecentVisit[]>(this.cleanRecents(readJson<unknown>(RECENT_KEY, [])));
  /** Favoris ORDONNÉS (identifiants ; clé historique `kb.bo.nav.pinned`, sens conservé). */
  readonly favorites = signal<string[]>(sanitizeFavorites(readJson<unknown>(PINNED_KEY, []), this.byId.keys()));
  readonly folded = signal<string[]>(stringList(readJson<unknown>(FOLDED_KEY, [])));
  readonly opened = signal<string[]>(stringList(readJson<unknown>(OPENED_KEY, [])));
  readonly prefs = signal<NavPrefs>(migratePrefs(readJson<unknown>(PREFS_KEY, null), this.folded()));

  /** Pages à onglets dépliées / repliées à la main (session seulement). */
  private readonly itemsOpened = signal<ReadonlySet<string>>(new Set());
  private readonly itemsClosed = signal<ReadonlySet<string>>(new Set());

  /** Surface flottante ouverte (méga-menu, Créer, aide, gestion des favoris, recherche). */
  readonly surface = signal<NavSurface>(null);
  readonly megaOpen = computed(() => this.surface() === 'mega');
  readonly createOpen = computed(() => this.surface() === 'create');
  readonly helpOpen = computed(() => this.surface() === 'help');
  readonly managerOpen = computed(() => this.surface() === 'manager');
  readonly searchOpen = computed(() => this.surface() === 'search');
  /** Demande d'ouverture de la recherche : texte de départ (« @competitions ») + compteur. */
  readonly searchRequest = signal<{ seq: number; seed: string }>({ seq: 0, seed: '' });
  /** Rubrique à mettre en évidence dans le méga-menu (ouvert depuis le fil d'Ariane). */
  readonly megaSection = signal<string | null>(null);
  /** Tiroir du menu (< 1 024 px). */
  readonly drawerOpen = signal(false);

  readonly recentEntries = computed(() => this.recents().map((r) => ({ entry: this.byId.get(r.id)!, at: r.at })).filter((r) => !!r.entry));
  readonly favoriteEntries = computed(() => this.favorites().map((id) => this.byId.get(id)).filter((e): e is NavEntry => !!e));

  constructor() {
    // Le catalogue est vérifié par un test (routes réelles, icônes) ; ici, un
    // simple filet pour un catalogue modifié sans relancer les tests.
    const problems = validateCatalog(this.catalog);
    if (problems.length) console.warn('[navigation] catalogue invalide :', problems);
    this.applyPrefs();
    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((e) => {
      const before = this.activeId() ?? parseUrl(this.url()).path;
      this.url.set(e.urlAfterRedirects);
      this.remember(e.urlAfterRedirects);
      // Une page qui réécrit sa propre URL (filtres, `url-sync.ts`) n'est pas une
      // navigation : tiroir et menus ne se ferment que si l'on change de page.
      if ((this.activeId() ?? parseUrl(e.urlAfterRedirects).path) === before) return;
      this.drawerOpen.set(false);
      if (this.surface() !== 'help' && this.surface() !== 'manager') this.surface.set(null);
    });
  }

  entry(id: string): NavEntry | undefined { return this.byId.get(id); }

  /** Lien Angular d'une entrée (`routerLink` + `queryParams`). */
  link(entry: NavEntry): { path: string; query: Record<string, string> | null } {
    return { path: entry.path, query: entry.query };
  }

  open(entry: NavEntry): void {
    void this.router.navigate([entry.path], { queryParams: entry.query ?? {} });
  }

  /** Ouvre une entrée dans un nouvel onglet du navigateur. */
  openInNewTab(entry: NavEntry): void {
    const tree = this.router.createUrlTree([entry.path], { queryParams: entry.query ?? {} });
    window.open(this.router.serializeUrl(tree), '_blank', 'noopener');
  }

  /** Nom d'une entrée dans une puce (« Messagerie › Support »). */
  chipLabel(entry: NavEntry): string { return chipLabel(entry); }

  /** Raccourci affiché d'une entrée (« G T »), sinon `null`. */
  shortcutOf(entry: NavEntry): string | null {
    return entry.shortcut ? entry.shortcut.toUpperCase() : null;
  }

  /* ── Récents ── */
  private remember(url: string): void {
    const hit = activeEntryFor(url, this.catalog);
    if (!hit) return;
    const id = hit.childId ?? hit.itemId;
    const next = [{ id, at: Date.now() }, ...this.recents().filter((r) => r.id !== id)].slice(0, RECENT_MAX);
    this.recents.set(next);
    writeJson(RECENT_KEY, next);
  }

  clearRecents(): void {
    this.recents.set([]);
    writeJson(RECENT_KEY, []);
  }

  private cleanRecents(list: unknown): RecentVisit[] {
    if (!Array.isArray(list)) return [];
    return list
      .filter((r): r is RecentVisit => !!r && typeof r.id === 'string' && typeof r.at === 'number' && this.byId.has(r.id))
      .slice(0, RECENT_MAX);
  }

  /* ── Favoris ── */
  isFavorite(id: string): boolean { return this.favorites().includes(id); }

  setFavorites(list: string[]): void {
    const next = sanitizeFavorites(list, this.byId.keys());
    this.favorites.set(next);
    writeJson(PINNED_KEY, next);
  }

  /** Ajoute ou retire ; un retrait propose « Annuler » (5 s). */
  toggleFavorite(id: string): void {
    const entry = this.byId.get(id);
    if (!entry) return;
    if (this.isFavorite(id)) { this.removeFavorite(id); return; }
    if (this.favorites().length >= FAVORITES_MAX) {
      this.dialog.toast(`${FAVORITES_MAX} favoris au plus : retirez-en un d'abord.`, 'warning');
      return;
    }
    this.setFavorites(toggleFavorite(this.favorites(), id));
    this.dialog.toast(`« ${chipLabel(entry)} » ajouté aux favoris`, 'success', 2500);
  }

  removeFavorite(id: string): void {
    const entry = this.byId.get(id);
    const { list, index } = removeFavorite(this.favorites(), id);
    if (index < 0) return;
    this.setFavorites(list);
    this.dialog.toast(`« ${entry ? chipLabel(entry) : id} » retiré des favoris`, 'info', 5000, {
      label: 'Annuler',
      run: () => this.setFavorites(insertFavorite(this.favorites(), id, index)),
    });
  }

  moveFavorite(id: string, toIndex: number): void {
    this.setFavorites(moveFavorite(this.favorites(), id, toIndex));
  }

  /** Rétablit les suggestions du catalogue (`quickActions`). */
  resetFavorites(): void {
    this.setFavorites(this.quickActions.map((e) => e.id));
  }

  /* ── Préférences ── */
  setPref<K extends keyof NavPrefs>(key: K, value: NavPrefs[K]): void {
    const next = { ...this.prefs(), [key]: value };
    this.prefs.set(next);
    writeJson(PREFS_KEY, next);
    this.applyPrefs();
  }

  private applyPrefs(): void {
    const p = this.prefs();
    this.ui.setDensity(p.density);
    this.ui.setFavBar(p.favBar);
  }

  /* ── Rubriques (accordéon) ── */
  /** URL où l'admin a replié la rubrique en cours : elle se rouvre à la navigation suivante. */
  private readonly activeClosedAt = signal<string | null>(null);

  private sectionState() {
    return {
      mode: this.prefs().sectionMode, opened: this.opened(), folded: this.folded(), activeSectionId: this.active()?.sectionId ?? null,
      activeClosed: this.activeClosedAt() !== null && this.activeClosedAt() === this.url(),
    };
  }

  isSectionOpen(sectionId: string): boolean { return isSectionOpen(sectionId, this.sectionState()); }

  toggleSection(sectionId: string): void {
    // La rubrique EN COURS se replie aussi (la flèche ne faisait rien) — pour cette page seulement.
    if (sectionId === this.active()?.sectionId) {
      this.activeClosedAt.set(this.isSectionOpen(sectionId) ? this.url() : null);
      return;
    }
    const { opened, folded } = toggleSectionState(sectionId, this.sectionState());
    this.setOpened(opened);
    this.setFolded(folded);
  }

  /** `*` : déplie toutes les rubriques. */
  expandAllSections(): void {
    const ids = this.menuSections.map((s) => s.id);
    if (this.prefs().sectionMode === 'focus') this.setOpened([...new Set([...this.opened(), ...ids])]);
    else this.setFolded(this.folded().filter((id) => !ids.includes(id)));
  }

  isFavoritesGroupOpen(): boolean {
    return isFavoritesGroupOpen(FAVORITES_GROUP_ID, this.prefs().favBar, this.opened(), this.folded());
  }

  toggleFavoritesGroup(): void {
    const open = this.isFavoritesGroupOpen();
    const without = (l: string[]) => l.filter((x) => x !== FAVORITES_GROUP_ID);
    if (this.prefs().favBar) this.setOpened(open ? without(this.opened()) : [...this.opened(), FAVORITES_GROUP_ID]);
    else this.setFolded(open ? [...this.folded(), FAVORITES_GROUP_ID] : without(this.folded()));
  }

  private setOpened(list: string[]): void { this.opened.set(list); writeJson(OPENED_KEY, list); }
  private setFolded(list: string[]): void { this.folded.set(list); writeJson(FOLDED_KEY, list); }

  /* ── Pages à onglets ── */
  /** Dépliée d'office quand la page (ou un de ses onglets) est active ; sinon à la main (session). */
  isItemOpen(itemId: string): boolean {
    if (this.itemsClosed().has(itemId)) return false;
    return this.itemsOpened().has(itemId) || this.active()?.itemId === itemId;
  }

  toggleItem(itemId: string): void {
    const open = this.isItemOpen(itemId);
    const opened = new Set(this.itemsOpened());
    const closed = new Set(this.itemsClosed());
    if (open) { opened.delete(itemId); closed.add(itemId); } else { opened.add(itemId); closed.delete(itemId); }
    this.itemsOpened.set(opened);
    this.itemsClosed.set(closed);
  }

  /* ── Surfaces ── */
  openSurface(s: NavSurface): void { this.surface.set(s); }
  closeSurface(s?: NavSurface): void { if (!s || this.surface() === s) this.surface.set(null); }
  toggleSurface(s: Exclude<NavSurface, null>): void { this.surface.set(this.surface() === s ? null : s); }

  /** Recherche de l'en-tête (Ctrl K, « / ») ; `seed` : texte de départ (« @competitions »). */
  openSearch(seed = ''): void {
    this.surface.set('search');
    this.searchRequest.update((r) => ({ seq: r.seq + 1, seed }));
  }
  closeSearch(): void { this.closeSurface('search'); }

  openMega(sectionId: string | null = null): void {
    this.megaSection.set(sectionId);
    this.surface.set('mega');
  }
}
