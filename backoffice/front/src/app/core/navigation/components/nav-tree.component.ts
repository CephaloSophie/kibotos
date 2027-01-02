/* =============================================================================
 * NAVIGATION · nav-tree.component.ts — Le menu de gauche : un ARBRE à 3 niveaux.
 * -----------------------------------------------------------------------------
 * `<k-nav-tree />` remplace `<k-nav-menu>`. Rendu du
 * catalogue `navigation.catalog.json`, sans liste en dur :
 *
 *   rubrique (N1) = TUILE colorée + gras   ·   page (N2) = icône nue
 *   onglet / vue (N3) = sans icône, plus petit, sur un filet d'arborescence
 *
 *   • groupe « Mes favoris » en tête (réordonnable : glisser ou Alt ↑ ↓) ;
 *   • ACCORDÉON focalisé (défaut) : seule la rubrique de la page en cours est
 *     dépliée, plus celles ouvertes à la main (retenues) — ou tout déplié
 *     (préférence) ; décisions dans `nav-prefs.ts` ;
 *   • les actions « créer » SORTENT de l'arbre : bouton « + » sur la ligne de
 *     la page ; étoile ☆ pour les favoris ;
 *   • CLAVIER du motif « Navigation Treeview » de l'APG (`tree-keys.ts`) : un
 *     seul arrêt de tabulation, ↑ ↓ → ← Début Fin Entrée, frappe directe,
 *     `*` (déplier les rubriques), `F` (favori), `N` (créer), Maj+F10 ou clic
 *     droit (menu contextuel).
 *
 * `[only]="sectionId"` : seulement les pages d'une rubrique (volet du rail).
 * ========================================================================== */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, Input, computed, effect, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { IconComponent } from '../../../shared/components/icon.component';
import { NavigationService } from '../services/navigation.service';
import { menuChildren, itemActions } from '../domain/catalog';
import type { NavChild, NavEntry, NavItem, NavSection } from '../domain/nav-types';
import { nextTreeFocus, typeahead, type TreeRow } from '../domain/tree-keys';
import { ancestorsOf, treeRows } from '../domain/tree-rows';
import { DragReorder } from '../services/drag-reorder';
import { NavTreeContextComponent, type NavTreeContext } from './nav-tree-context.component';

/** Au-delà, la lettre suivante commence un autre nom. */
const TYPING_MS = 600;
const hasModifier = (event: KeyboardEvent): boolean => event.ctrlKey || event.metaKey || event.altKey;

@Component({
  selector: 'k-nav-tree',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink, NgTemplateOutlet, IconComponent, NavTreeContextComponent],
  templateUrl: './nav-tree.component.html',
  styleUrl: './nav-tree.component.scss',
})
export class NavTreeComponent {
  readonly nav = inject(NavigationService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly cdr = inject(ChangeDetectorRef);

  /** Seulement les pages d'une rubrique (volet du rail). */
  @Input() only: string | null = null;

  readonly sections = computed<NavSection[]>(() => this.nav.menuSections);
  readonly onlySection = computed(() => this.nav.menuSections.find((s) => s.id === this.only) ?? null);
  readonly activeSection = computed(() => this.nav.active()?.sectionId ?? null);
  readonly activeItem = computed(() => this.nav.active()?.itemId ?? null);
  readonly activeChild = computed(() => this.nav.active()?.childId ?? null);
  readonly favOpen = computed(() => { this.nav.opened(); this.nav.folded(); this.nav.prefs(); return this.nav.isFavoritesGroupOpen(); });

  /** Ligne qui porte le seul arrêt de tabulation (choisie au clavier, sinon la ligne active). */
  private readonly focused = signal<string | null>(null);
  readonly context = signal<NavTreeContext | null>(null);
  readonly dropSlot = signal<number | null>(null);
  private typed = '';
  private typedAt = 0;

  readonly drag = new DragReorder({
    axis: 'y',
    items: () => [...this.host.nativeElement.querySelectorAll<HTMLElement>('.favs > li[role="treeitem"]')],
    onSlot: (slot) => this.dropSlot.set(slot),
    onDrop: (from, to) => {
      const id = this.nav.favorites()[from];
      if (id) this.nav.moveFavorite(id, to);
    },
  });

  /** Lignes VISIBLES, à plat, dans l'ordre d'affichage (clavier). */
  readonly rows = computed<TreeRow[]>(() => this.buildRows(false));

  /** Clé de la ligne active (page ou onglet de l'URL), si elle est visible. */
  private readonly activeKey = computed<string | null>(() => {
    const a = this.nav.active();
    if (!a) return null;
    const keys = new Set(this.rows().map((r) => r.id));
    if (a.childId && keys.has(`sub:${a.childId}`)) return `sub:${a.childId}`;
    return keys.has(`item:${a.itemId}`) ? `item:${a.itemId}` : null;
  });

  private readonly tabKey = computed(() => {
    const rows = this.rows();
    const f = this.focused();
    if (f && rows.some((r) => r.id === f)) return f;
    return this.activeKey() ?? rows[0]?.id ?? null;
  });

  constructor() {
    // La ligne active est amenée à l'écran à l'arrivée et à chaque navigation.
    effect(() => {
      this.nav.url();
      setTimeout(() => this.host.nativeElement.querySelector('.line.active, .sub.active')?.scrollIntoView({ block: 'nearest' }));
    });
  }

  tab(key: string): number { return this.tabKey() === key ? 0 : -1; }

  subs(item: NavItem): NavChild[] { return menuChildren(item); }

  actions(item: NavItem): NavEntry[] {
    return itemActions(item).map((c) => this.nav.entry(c.id)).filter((e): e is NavEntry => !!e);
  }

  colorOf(item: NavItem): string { return this.nav.entry(item.id)?.sectionColor ?? 'var(--primary)'; }

  /** Onglet en cours d'une page (entrée du catalogue), pour y mener. */
  hereChild(item: NavItem): NavChild | null {
    const id = this.activeChild();
    return id ? this.subs(item).find((x) => x.id === id) ?? null : null;
  }

  /** Onglet en cours d'une page (libellé court). */
  childLabel(item: NavItem): string {
    const id = this.activeChild();
    const c = id ? this.subs(item).find((x) => x.id === id) : null;
    return c ? (c.shortLabel ?? c.label) : '';
  }

  /** « Vous êtes ici » d'une rubrique en cours repliée : page (› onglet), lien vers elle. */
  readonly here = computed<{ text: string; icon: string; path: string; query: Record<string, string> } | null>(() => {
    const a = this.nav.active();
    if (!a) return null;
    const item = this.nav.menuSections.find((s) => s.id === a.sectionId)?.items.find((i) => i.id === a.itemId);
    if (!item) return null;
    const child = a.childId ? menuChildren(item).find((c) => c.id === a.childId) : null;
    return {
      text: child ? `${item.label} › ${child.shortLabel ?? child.label}` : item.label,
      icon: item.icon, path: child?.path ?? item.path ?? '/', query: (child?.query ?? {}) as Record<string, string>,
    };
  });

  keysHint(item: NavItem): string {
    return itemActions(item).length ? 'F : favori, N : créer' : 'F : favori';
  }

  /* ── Lignes ── */
  private buildRows(all: boolean): TreeRow[] {
    return treeRows({
      only: this.only ? this.onlySection() ?? { id: this.only, label: '', icon: '', items: [] } : null,
      sections: this.sections(),
      favorites: this.nav.favoriteEntries().map((e) => ({ id: e.id, label: this.nav.chipLabel(e) })),
      favoritesOpen: this.favOpen(),
      isSectionOpen: (id) => this.nav.isSectionOpen(id),
      isItemOpen: (id) => this.nav.isItemOpen(id),
    }, all);
  }

  /** Entrée du catalogue d'une ligne (`null` pour une rubrique ou le groupe des favoris). */
  private entryOf(key: string): NavEntry | null {
    const [kind, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
    if (kind === 'item' || kind === 'sub' || kind === 'fav') return this.nav.entry(id) ?? null;
    return null;
  }

  toggle(key: string): void {
    if (key === 'fav') this.nav.toggleFavoritesGroup();
    else if (key.startsWith('sec:')) {
      const id = key.slice(4);
      // Rubrique d'UNE seule page (l'Accueil) : son en-tête est le lien. Un clic y mène
      // directement (la rubrique active s'ouvre seule) au lieu de déplier une liste d'un élément.
      const section = this.sections().find((s) => s.id === id);
      const only = section?.items.length === 1 ? section.items[0] : null;
      if (only?.path && !this.nav.isSectionOpen(id)) void this.router.navigateByUrl(only.path);
      else this.nav.toggleSection(id);
    }
    else if (key.startsWith('item:')) this.nav.toggleItem(key.slice(5));
  }

  private openRow(key: string, newTab = false): void {
    if (key === 'fav' || key.startsWith('sec:')) { this.toggle(key); return; }
    const entry = this.entryOf(key);
    if (!entry) return;
    if (newTab) { this.nav.openInNewTab(entry); return; }
    this.nav.drawerOpen.set(false);
    this.nav.open(entry);
  }

  /** Focus sur une ligne : tout de suite si elle est rendue (frappes rapides), sinon après le rendu (ligne qui vient d'apparaître). */
  private focusRow(key: string): void {
    this.focused.set(key);
    const find = () => this.host.nativeElement.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`);
    // La LIGNE (pas tout le groupe qu'elle contient) est amenée à l'écran.
    const show = (el: HTMLElement) => {
      el.focus({ preventScroll: true });
      (el.querySelector<HTMLElement>(':scope > .sec-row, :scope > .line, :scope > .sub') ?? el).scrollIntoView({ block: 'nearest' });
    };
    const now = find();
    if (now) show(now);
    setTimeout(() => {
      if (this.focused() !== key) return; // une autre touche a déjà déplacé le focus
      const el = find();
      if (el && document.activeElement !== el) show(el);
    });
  }

  onFocusIn(event: FocusEvent): void {
    const li = (event.target as HTMLElement).closest<HTMLElement>('li[role="treeitem"]');
    if (li?.dataset['key'] && this.host.nativeElement.contains(li)) this.focused.set(li.dataset['key']);
  }

  /** Un lien choisi dans le tiroir le ferme (même s'il mène à la page déjà ouverte). */
  onClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).closest('a[href]') && this.nav.drawerOpen()) this.nav.drawerOpen.set(false);
  }

  /* ── Clavier ── */
  /** Chaque famille de touches répond si elle a agi ; la première l'emporte. */
  onKey(event: KeyboardEvent): void {
    const li = (event.target as HTMLElement).closest<HTMLElement>('li[role="treeitem"]');
    const key = li?.dataset['key'];
    if (!key || event.target !== li) return; // une touche dans le menu contextuel ne concerne pas l'arbre
    const handled = this.favoriteKey(event, key) || this.menuKey(event, key, li) || this.movementKey(event, key)
      || this.shortcutKey(event, key, li) || this.typedKey(event, key);
    if (handled) event.preventDefault();
  }

  /** Dans les favoris : Alt ↑ ↓ réordonne, Suppr retire. */
  private favoriteKey(event: KeyboardEvent, key: string): boolean {
    if (!key.startsWith('fav:')) return false;
    const id = key.slice(4);
    if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      this.nav.moveFavorite(id, this.nav.favorites().indexOf(id) + (event.key === 'ArrowUp' ? -1 : 1));
      this.cdr.detectChanges();
      this.focusRow(key);
      return true;
    }
    if (event.key !== 'Delete' || hasModifier(event)) return false;
    this.nav.removeFavorite(id);
    this.focusRow('fav');
    return true;
  }

  /** Maj F10, ou la touche Menu. */
  private menuKey(event: KeyboardEvent, key: string, li: HTMLElement): boolean {
    if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return false;
    this.showContextUnder(key, li);
    return true;
  }

  /** Flèches, Début, Fin, Entrée ; Ctrl Entrée ouvre dans un nouvel onglet. */
  private movementKey(event: KeyboardEvent, key: string): boolean {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      this.openRow(key, true);
      return true;
    }
    if (hasModifier(event) && event.key !== 'Enter') return false;
    const move = nextTreeFocus(this.rows(), key, event.key);
    if (!move) return false;
    if (move.toggle) this.toggle(move.toggle);
    if (move.open) this.openRow(move.open);
    this.focusRow(move.focusId);
    return true;
  }

  /** `*` déplie tout, `f` met en favori, `n` crée : tant qu'on n'est pas en train de taper un nom. */
  private shortcutKey(event: KeyboardEvent, key: string, li: HTMLElement): boolean {
    if (hasModifier(event) || this.isTyping() || (event.shiftKey && event.key !== '*')) return false;
    const entry = this.entryOf(key);
    switch (event.key.toLowerCase()) {
      case '*':
        this.nav.expandAllSections();
        return true;
      case 'f':
        if (entry) this.nav.toggleFavorite(entry.id);
        return true;
      case 'n':
        this.create(key, entry, li);
        return true;
      default:
        return false;
    }
  }

  /** La création de la page, ou le menu s'il y en a plusieurs. */
  private create(key: string, entry: NavEntry | null | undefined, li: HTMLElement): void {
    const page = entry?.kind === 'page' ? entry : entry?.parentId ? this.nav.entry(entry.parentId) : null;
    const actions = this.actionsOf(page);
    if (actions.length === 1) this.nav.open(actions[0]!);
    else if (actions.length > 1) this.showContextUnder(key, li);
  }

  /** Une lettre mène à la ligne dont le nom commence ainsi. */
  private typedKey(event: KeyboardEvent, key: string): boolean {
    if (hasModifier(event) || event.shiftKey || !/^[\p{L}\p{N} ]$/u.test(event.key)) return false;
    const letter = event.key.toLowerCase();
    this.typed = this.isTyping() ? this.typed + letter : letter;
    this.typedAt = Date.now();
    const target = typeahead(this.buildRows(true), key, this.typed);
    if (target) {
      this.reveal(target);
      this.focusRow(target);
    }
    return true;
  }

  private isTyping(): boolean { return this.typed.length > 0 && Date.now() - this.typedAt < TYPING_MS; }

  /** Déplie ce qu'il faut pour qu'une ligne trouvée par frappe directe soit visible. */
  private reveal(key: string): void {
    if (this.rows().some((r) => r.id === key)) return;
    for (const p of ancestorsOf(this.buildRows(true), key)) if (!this.rows().find((r) => r.id === p)?.expanded) this.toggle(p);
  }

  /* ── Menu contextuel ── */
  onContextMenu(event: MouseEvent): void {
    const li = (event.target as HTMLElement).closest<HTMLElement>('li[role="treeitem"]');
    const key = li?.dataset['key'];
    if (!key || !this.entryOf(key)) return;
    event.preventDefault();
    this.showContext(key, event.clientX, event.clientY);
  }

  openContext(key: string, event: MouseEvent): void {
    event.stopPropagation();
    const r = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.showContext(key, r.left, r.bottom + 4);
  }

  private showContextUnder(key: string, li: HTMLElement): void {
    const row = li.getBoundingClientRect();
    this.showContext(key, row.left + 40, row.bottom);
  }

  private actionsOf(page: NavEntry | null | undefined): NavEntry[] {
    return (page?.actionIds ?? []).map((id) => this.nav.entry(id)).filter((entry): entry is NavEntry => !!entry);
  }

  private showContext(key: string, x: number, y: number): void {
    const entry = this.entryOf(key);
    if (!entry) return;
    const actions = this.actionsOf(entry.kind === 'page' ? entry : null);
    this.context.set({ key, entry, actions, x: Math.min(x, window.innerWidth - 260), y: Math.min(y, window.innerHeight - 160) });
  }

  contextClosed(menu: NavTreeContext, restoreFocus: boolean): void {
    this.context.set(null);
    if (restoreFocus) this.focusRow(menu.key);
  }

  /** Utilisé par le rail : focus sur la première ligne du volet. */
  focusFirst(): void {
    const first = this.rows()[0];
    if (first) this.focusRow(first.id);
  }
}
