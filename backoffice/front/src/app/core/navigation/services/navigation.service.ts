/* =============================================================================
 * NAVIGATION · navigation.service.ts — l'état de la navigation, pour les écrans.
 * -----------------------------------------------------------------------------
 * Une seule source : `navigation.catalog.json`, validé, mis à plat et indexé
 * une fois (aucun appel à l'API). Ce service est une façade : il branche le
 * routeur sur quatre états, chacun dans son fichier —
 *
 *   recent-visits    les 12 dernières pages
 *   favorite-pages   les favoris ordonnés, au retrait annulable
 *   menu-folding     ce qui est déplié dans le menu
 *   nav-surfaces     la surface flottante ouverte, le tiroir
 *
 * Les décisions sont dans `../domain/`, pur et testé.
 * ========================================================================== */
import { Injectable, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { DialogService } from '../../../shared/services/dialog.service';
import { AuthService } from '../../auth/auth.service';
import { UiService } from '../../ui/ui.service';
import { activeEntryFor, parseUrl } from '../domain/active-entry';
import { catalogFor, createEntries, flattenCatalog, menuSections, quickActionEntries, shortcutMap } from '../domain/catalog';
import { catalogStats } from '../domain/catalog-stats';
import { validateCatalog } from '../domain/catalog-validation';
import { migratePrefs, type NavPrefs } from '../domain/nav-prefs';
import type { NavCatalog, NavEntry, NavSection } from '../domain/nav-types';
import { chipLabel, crumbTrail } from '../domain/nav-views';
import catalogJson from '../domain/navigation.catalog.json';
import { buildIndex, type NavIndex } from '../domain/search/search-index';
import { FavoritePages } from './favorite-pages';
import { MenuFolding } from './menu-folding';
import { NAV_KEYS, readStored, store } from './nav-storage';
import { NavSurfaces, type NavSurface } from './nav-surfaces';
import { RecentVisits } from './recent-visits';

@Injectable({ providedIn: 'root' })
export class NavigationService {
  private readonly router = inject(Router);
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

  private readonly visits = new RecentVisits((id) => this.byId.has(id));
  readonly recents = this.visits.list.asReadonly();
  readonly recentEntries = computed(() => this.recents().map((r) => ({ entry: this.byId.get(r.id)!, at: r.at })).filter((r) => !!r.entry));

  private readonly pages = new FavoritePages(this.byId, inject(DialogService));
  readonly favorites = this.pages.list.asReadonly();
  readonly favoriteEntries = computed(() => this.favorites().map((id) => this.byId.get(id)).filter((e): e is NavEntry => !!e));

  private readonly folding: MenuFolding = new MenuFolding(this.url, () => this.active(), () => this.prefs());
  readonly folded = this.folding.folded.asReadonly();
  readonly opened = this.folding.opened.asReadonly();
  readonly prefs = signal<NavPrefs>(migratePrefs(readStored(NAV_KEYS.prefs, null), this.folded()));

  private readonly surfaces = new NavSurfaces();
  readonly surface = this.surfaces.current.asReadonly();
  readonly megaOpen = this.surfaces.megaOpen;
  readonly createOpen = this.surfaces.createOpen;
  readonly helpOpen = this.surfaces.helpOpen;
  readonly managerOpen = this.surfaces.managerOpen;
  readonly searchOpen = this.surfaces.searchOpen;
  readonly searchRequest = this.surfaces.searchRequest.asReadonly();
  readonly megaSection = this.surfaces.megaSection.asReadonly();
  readonly drawerOpen = this.surfaces.drawerOpen;

  constructor() {
    // Le catalogue est vérifié par un test (routes réelles, icônes) ; ici, un
    // simple filet pour un catalogue modifié sans relancer les tests.
    const problems = validateCatalog(this.catalog);
    if (problems.length) console.warn('[navigation] catalogue invalide :', problems);
    this.applyPrefs();
    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((e) => this.arrived(e.urlAfterRedirects));
  }

  private arrived(url: string): void {
    const before = this.activeId() ?? parseUrl(this.url()).path;
    this.url.set(url);
    const id = this.activeId();
    if (id) this.visits.remember(id);
    // Une page qui réécrit sa propre URL (filtres) n'est pas une navigation :
    // tiroir et menus ne se ferment que si l'on change de page.
    if ((id ?? parseUrl(url).path) !== before) this.surfaces.pageChanged();
  }

  entry(id: string): NavEntry | undefined { return this.byId.get(id); }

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
  shortcutOf(entry: NavEntry): string | null { return entry.shortcut ? entry.shortcut.toUpperCase() : null; }

  clearRecents(): void { this.visits.clear(); }

  isFavorite(id: string): boolean { return this.pages.has(id); }
  setFavorites(list: string[]): void { this.pages.set(list); }
  toggleFavorite(id: string): void { this.pages.toggle(id); }
  removeFavorite(id: string): void { this.pages.remove(id); }
  moveFavorite(id: string, toIndex: number): void { this.pages.move(id, toIndex); }
  /** Rétablit les suggestions du catalogue (`quickActions`). */
  resetFavorites(): void { this.pages.set(this.quickActions.map((e) => e.id)); }

  setPref<K extends keyof NavPrefs>(key: K, value: NavPrefs[K]): void {
    const next = { ...this.prefs(), [key]: value };
    this.prefs.set(next);
    store(NAV_KEYS.prefs, next);
    this.applyPrefs();
  }

  private applyPrefs(): void {
    const p = this.prefs();
    this.ui.setDensity(p.density);
    this.ui.setFavBar(p.favBar);
  }

  isSectionOpen(id: string): boolean { return this.folding.isSectionOpen(id); }
  toggleSection(id: string): void { this.folding.toggleSection(id); }
  /** `*` : déplie toutes les rubriques. */
  expandAllSections(): void { this.folding.expandAll(this.menuSections.map((s) => s.id)); }
  isFavoritesGroupOpen(): boolean { return this.folding.isFavoritesOpen(); }
  toggleFavoritesGroup(): void { this.folding.toggleFavorites(); }
  isItemOpen(id: string): boolean { return this.folding.isItemOpen(id); }
  toggleItem(id: string): void { this.folding.toggleItem(id); }

  openSurface(surface: NavSurface): void { this.surfaces.open(surface); }
  closeSurface(surface?: NavSurface): void { this.surfaces.close(surface); }
  toggleSurface(surface: Exclude<NavSurface, null>): void { this.surfaces.toggle(surface); }
  /** Recherche de l'en-tête (Ctrl K, « / ») ; `seed` : texte de départ (« @competitions »). */
  openSearch(seed = ''): void { this.surfaces.openSearch(seed); }
  closeSearch(): void { this.surfaces.close('search'); }
  openMega(sectionId: string | null = null): void { this.surfaces.openMega(sectionId); }
}
