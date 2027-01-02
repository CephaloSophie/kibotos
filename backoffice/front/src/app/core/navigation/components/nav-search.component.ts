/* =============================================================================
 * NAVIGATION · nav-search.component.ts — Recherche instantanée des rubriques.
 * -----------------------------------------------------------------------------
 * `<k-nav-search />` : UN composant pour toutes les recherches du back-office.
 * Tout se calcule dans le navigateur (`nav-search.ts`, index construit une
 * fois) : chaque frappe met à jour les résultats sans aucun appel à l'API.
 *
 *   mode `dropdown` : le champ de l'EN-TÊTE ; au focus (clic,
 *        Ctrl/⌘ K, « / ») la liste s'ouvre SOUS le champ ;
 *   mode `sheet`    : feuille plein écran (fenêtre très étroite, < 760 px) ;
 *   mode `inline`   : posé dans une page (Accueil ; « Ajouter une page… » de
 *        la gestion des favoris avec `pickOnly`) ;
 *
 *   • résultats GROUPÉS par rubrique (tuile colorée), libellé SURLIGNÉ, fil
 *     « Rubrique › Page · description », nature (Page, Onglet, Vue, Créer), ☆ ;
 *   • AUTOCOMPLÉTION : la fin du mot en grisé (Tab l'accepte) et les mots
 *     proposés en pastilles ; RUBRIQUE CIBLÉE : pastilles, ou `@rubrique` ;
 *   • sans texte : pages récentes, favoris et suggestions ;
 *   • clavier : ↑ ↓ choisir, Entrée ouvrir, Ctrl/⌘ Entrée nouvel onglet,
 *     Maj Entrée favori, Tab compléter, Échap effacer / fermer ;
 *   • ARIA : `combobox` + `listbox` / `option`, `aria-activedescendant`.
 * ========================================================================== */
import {
  ChangeDetectionStrategy,
  type AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  type OnDestroy,
  type OnInit,
  Output,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { IconComponent } from '../../../shared/components/icon.component';
import { NavigationService } from '../services/navigation.service';
import { complete } from '../domain/search/complete';
import { parseQuery } from '../domain/search/search-query';
import { search } from '../domain/search/search';
import { splitHighlight } from '../domain/search/highlight';
import type { NavEntry, NavKind } from '../domain/nav-types';

interface Row { entry: NavEntry; parts: { text: string; on: boolean }[]; group: string; groupColor: string }

const KIND_LABELS: Record<NavKind, string> = { page: 'Page', tab: 'Onglet', view: 'Vue', action: 'Créer' };
let uid = 0;

@Component({
  selector: 'k-nav-search',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [IconComponent],
  templateUrl: './nav-search.component.html',
  styleUrl: './nav-search.component.scss',
})
export class NavSearchComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly nav = inject(NavigationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** `dropdown` : en-tête ; `sheet` : feuille plein écran ; `inline` : dans une page. */
  @Input() mode: 'dropdown' | 'sheet' | 'inline' = 'inline';
  @Input() autofocus = false;
  /** Texte de départ (ex. « @competitions »). */
  @Input() seed = '';
  /** Sélection seule (ajouter un favori) : `picked` est émis, aucune navigation. */
  @Input() pickOnly = false;
  /** Une entrée a été choisie. */
  @Output() picked = new EventEmitter<NavEntry>();
  /** Échap sur un champ vide (la feuille se ferme). */
  @Output() dismissed = new EventEmitter<void>();

  @ViewChild('input') private input?: ElementRef<HTMLInputElement>;

  readonly listId = `nav-results-${++uid}`;
  readonly modKey = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';
  readonly query = signal('');
  readonly scope = signal<string | null>(null);
  readonly selected = signal(0);
  private lastSeq = this.nav.searchRequest().seq;

  readonly completion = computed(() => complete(this.query(), this.nav.index));
  readonly hasQuery = computed(() => { const p = parseQuery(this.query(), this.nav.index); return p.tokens.length > 0 || !!p.sectionId; });

  /** Liste visible : en-tête quand la recherche est ouverte ; dans une page, toujours (le champ et les pastilles). */
  readonly panelOpen = computed(() => (this.mode === 'dropdown' ? this.nav.searchOpen() : true));
  readonly showList = computed(() => this.mode !== 'inline' || this.hasQuery() || !!this.scope() || (this.pickOnly && !!this.query()));
  readonly placeholder = computed(() => {
    if (this.pickOnly) return 'Ajouter une page… (recherche)';
    if (this.mode === 'inline') return 'Que cherchez-vous ? « série », « pub », « @boutique vip »…';
    return 'Rechercher une page, un onglet, une action…';
  });

  readonly rows = computed<Row[]>(() => {
    const raw = this.query();
    const recentIds = this.nav.recents().map((r) => r.id);
    const pinnedIds = this.nav.favorites();
    const mk = (entry: NavEntry, group: string, groupColor = entry.sectionColor): Row => ({ entry, parts: [{ text: entry.label, on: false }], group, groupColor });
    if (!raw.trim()) {
      // Rien de tapé : la rubrique choisie, sinon récents, favoris, suggestions.
      const scope = this.scope();
      if (scope) return this.nav.entries.filter((e) => e.sectionId === scope).map((e) => mk(e, e.parentLabel ? `${e.sectionLabel} › ${e.parentLabel}` : e.sectionLabel));
      if (this.mode === 'inline') return [];
      const rows: Row[] = [];
      const seen = new Set<string>();
      const add = (entry: NavEntry, group: string) => {
        if (seen.has(entry.id)) return;
        seen.add(entry.id);
        rows.push(mk(entry, group, 'var(--primary)'));
      };
      this.nav.recentEntries().slice(0, 6).forEach((r) => add(r.entry, 'Récemment ouvert'));
      this.nav.favoriteEntries().forEach((e) => add(e, 'Favoris'));
      this.nav.quickActions.forEach((e) => add(e, 'Suggestions'));
      return rows;
    }
    let hits = search(raw, this.nav.index, { sectionId: this.scope(), recentIds, pinnedIds, limit: 40 });
    if (this.pickOnly) hits = hits.filter((h) => !pinnedIds.includes(h.entry.id));
    // Groupés par rubrique, dans l'ordre du meilleur résultat de chaque rubrique.
    const order: string[] = [];
    for (const h of hits) if (!order.includes(h.entry.sectionId)) order.push(h.entry.sectionId);
    return order.flatMap((sectionId) => hits.filter((h) => h.entry.sectionId === sectionId))
      .map((h) => ({ entry: h.entry, parts: splitHighlight(h.entry.label, h.highlight), group: h.entry.sectionLabel, groupColor: h.entry.sectionColor }));
  });

  constructor() {
    // Ctrl K, « / », fil d'Ariane, loupe d'une carte de l'Accueil : la recherche
    // de l'en-tête (ou la feuille) prend le focus avec son texte de départ.
    effect(() => {
      const req = this.nav.searchRequest();
      if (this.mode === 'inline' || req.seq === this.lastSeq) return;
      this.lastSeq = req.seq;
      untracked(() => {
        this.query.set(req.seed);
        this.scope.set(null);
        this.selected.set(0);
        // Focus tout de suite (la frappe qui suit Ctrl K arrive dans le champ),
        // puis après le rendu (feuille qui vient d'apparaître).
        this.focus();
        setTimeout(() => this.focus());
      });
    });
  }

  ngOnInit(): void { if (this.seed) this.query.set(this.seed); }
  ngAfterViewInit(): void { if (this.autofocus) setTimeout(() => this.focus()); }
  ngOnDestroy(): void { document.removeEventListener('pointerdown', this.outside, { capture: true }); }

  focus(): void { this.input?.nativeElement.focus(); }
  optionId(i: number): string { return `${this.listId}-o${i}`; }
  kindLabel(kind: NavKind): string { return KIND_LABELS[kind]; }

  onFocus(): void {
    if (this.mode === 'dropdown' && !this.nav.searchOpen()) this.nav.openSurface('search');
    if (this.mode === 'dropdown') document.addEventListener('pointerdown', this.outside, { capture: true });
  }

  onInput(value: string): void {
    this.setQuery(value);
    if (this.mode === 'dropdown' && !this.nav.searchOpen()) this.nav.openSurface('search');
  }

  setQuery(value: string): void {
    this.query.set(value);
    this.selected.set(0);
  }

  setScope(sectionId: string | null): void {
    this.scope.set(sectionId);
    this.selected.set(0);
    this.focus();
  }

  /** Clic hors du champ et de sa liste : la liste se ferme. */
  private readonly outside = (event: Event): void => {
    if (this.host.nativeElement.contains(event.target as Node)) return;
    this.close(false);
  };

  @HostListener('focusout', ['$event'])
  onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (this.mode === 'dropdown' && next && !this.host.nativeElement.contains(next)) this.close(false);
  }

  private close(blur: boolean): void {
    document.removeEventListener('pointerdown', this.outside, { capture: true });
    if (this.mode === 'dropdown') this.nav.closeSearch();
    if (blur) this.input?.nativeElement.blur();
  }

  onKey(event: KeyboardEvent): void {
    const count = this.rows().length;
    switch (event.key) {
      case 'ArrowDown': event.preventDefault(); if (count) this.selected.set((this.selected() + 1) % count); this.scrollToSelected(); break;
      case 'ArrowUp': event.preventDefault(); if (count) this.selected.set((this.selected() - 1 + count) % count); this.scrollToSelected(); break;
      case 'Enter': {
        event.preventDefault();
        const row = this.rows()[this.selected()];
        if (!row) break;
        if (event.shiftKey && !this.pickOnly) { this.nav.toggleFavorite(row.entry.id); break; }
        this.openRow(row, event);
        break;
      }
      case 'Tab': {
        const first = this.completion().suggestions[0];
        if (first && !event.shiftKey) { event.preventDefault(); this.setQuery(first.accept); }
        break;
      }
      case 'Escape':
        // Un champ rempli s'efface d'abord ; vide, l'en-tête ferme sa liste, la
        // feuille se ferme, et dans une page Échap remonte (boîte qui le contient).
        if (this.query()) { this.setQuery(''); }
        else if (this.mode === 'dropdown') { this.close(true); }
        else if (this.mode === 'sheet') { this.dismissed.emit(); }
        else break;
        event.preventDefault();
        event.stopPropagation();
        break;
    }
  }

  openRow(row: Row, event?: MouseEvent | KeyboardEvent): void {
    if (this.pickOnly) {
      this.picked.emit(row.entry);
      this.setQuery('');
      return;
    }
    if (event && (event.ctrlKey || event.metaKey)) { this.nav.openInNewTab(row.entry); return; }
    this.nav.open(row.entry);
    this.picked.emit(row.entry);
    if (this.mode !== 'inline') {
      this.setQuery('');
      this.close(true);
    }
  }

  private scrollToSelected(): void {
    setTimeout(() => this.host.nativeElement.querySelector('.row.sel')?.scrollIntoView({ block: 'nearest' }));
  }
}
