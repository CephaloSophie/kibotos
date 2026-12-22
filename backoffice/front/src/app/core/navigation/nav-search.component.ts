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
  AfterViewInit, Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, ViewChild,
  computed, effect, inject, signal, untracked,
} from '@angular/core';
import { IconComponent } from '../../shared/components/icon.component';
import { NavigationService } from './navigation.service';
import { complete, parseQuery, search, splitHighlight } from './nav-search';
import type { NavEntry, NavKind } from './nav-model';

interface Row { entry: NavEntry; parts: { text: string; on: boolean }[]; group: string; groupColor: string }

const KIND_LABELS: Record<NavKind, string> = { page: 'Page', tab: 'Onglet', view: 'Vue', action: 'Créer' };
let uid = 0;

@Component({
  selector: 'k-nav-search',
  imports: [IconComponent],
  template: `
    <div class="box" [class]="'mode-' + mode" [class.open]="panelOpen()">
      <div class="field" (click)="focus()">
        <k-icon name="search" [size]="mode === 'inline' && !pickOnly ? 19 : 16" />
        <div class="input-wrap">
          <span class="ghost" aria-hidden="true"><span class="typed">{{ query() }}</span>{{ completion().ghost }}</span>
          <input #input type="text" [value]="query()" (input)="onInput($any($event.target).value)" (keydown)="onKey($event)" (focus)="onFocus()"
                 [placeholder]="placeholder()" autocomplete="off" spellcheck="false" role="combobox"
                 aria-autocomplete="list" [attr.aria-expanded]="panelOpen()" [attr.aria-controls]="listId"
                 [attr.aria-activedescendant]="panelOpen() && rows().length ? optionId(selected()) : null"
                 [attr.aria-label]="pickOnly ? 'Ajouter une page aux favoris' : 'Rechercher dans le back-office'" data-testid="nav-search-input" />
        </div>
        @if (query()) { <button type="button" class="clear" (click)="$event.stopPropagation(); setQuery(''); focus()" aria-label="Effacer" title="Effacer"><k-icon name="x" [size]="14" /></button> }
        @if (mode === 'dropdown' && !query()) { <kbd class="kbd-k">{{ modKey }} K</kbd> }
        @if (mode === 'inline' && !pickOnly && !query()) { <kbd>/</kbd> }
        @if (mode === 'sheet') { <button type="button" class="clear" (click)="dismissed.emit()" aria-label="Fermer la recherche"><kbd>Échap</kbd></button> }
      </div>

      @if (panelOpen()) {
        <div class="panel" [attr.data-testid]="mode === 'inline' ? null : 'nav-palette'">
          @if (!pickOnly) {
            <div class="scopes" role="tablist" aria-label="Rubrique">
              <button type="button" role="tab" class="scope" [class.on]="!scope()" [attr.aria-selected]="!scope()" (click)="setScope(null)">Tout</button>
              @for (s of nav.sections; track s.id) {
                <button type="button" role="tab" class="scope acc" [style.--acc]="s.color || 'var(--primary)'" [class.on]="scope() === s.id"
                        [attr.aria-selected]="scope() === s.id" (click)="setScope(s.id)" [title]="s.label">
                  <span class="d"></span>{{ mode === 'inline' ? s.label : (s.shortLabel ?? s.label) }}
                </button>
              }
            </div>
          }

          @if (completion().suggestions.length) {
            <div class="completions" aria-label="Suggestions">
              @for (c of completion().suggestions; track c.word) {
                <button type="button" (click)="setQuery(c.accept); focus()">{{ c.word }}</button>
              }
            </div>
          }

          @if (showList()) {
            <div class="results" role="listbox" [id]="listId" [attr.aria-label]="pickOnly ? 'Pages' : 'Résultats'" data-testid="nav-search-results">
              @if (rows().length === 0 && hasQuery()) {
                <div class="empty" role="presentation">
                  <b>Aucune page ne correspond.</b>
                  <span>Essayez un autre mot (« diamants », « classeur », « prix »), moins de mots, ou une autre rubrique. Les fautes de frappe légères sont tolérées.</span>
                </div>
              }
              @for (row of rows(); track row.entry.id; let i = $index) {
                @if (i === 0 || rows()[i - 1].group !== row.group) {
                  <div class="group acc" role="presentation" [style.--acc]="row.groupColor"><span class="d"></span>{{ row.group }}</div>
                }
                <div class="row acc" role="option" [id]="optionId(i)" [style.--acc]="row.entry.sectionColor" [class.sel]="i === selected()"
                     [attr.aria-selected]="i === selected()" (click)="openRow(row, $event)" (mouseenter)="selected.set(i)"
                     [attr.data-testid]="'nav-hit-' + row.entry.id">
                  <span class="tile"><k-icon [name]="row.entry.icon" [size]="15" /></span>
                  <span class="r-main">
                    <!-- Sans espace entre les morceaux : ils se recollent en un seul libellé. -->
                    <span class="r-label">@for (p of row.parts; track $index) {@if (p.on) {<mark>{{ p.text }}</mark>} @else {<span>{{ p.text }}</span>}}</span>
                    <span class="r-sub">{{ row.entry.sectionLabel }}@if (row.entry.parentLabel) { › {{ row.entry.parentLabel }} }@if (row.entry.description) { · {{ row.entry.description }} }</span>
                  </span>
                  <span class="kind" [attr.data-kind]="row.entry.kind">{{ kindLabel(row.entry.kind) }}</span>
                  @if (pickOnly) {
                    <span class="add-hint"><k-icon name="plus" [size]="13" /> Ajouter</span>
                  } @else {
                    <button type="button" class="star" [class.on]="nav.isFavorite(row.entry.id)" tabindex="-1"
                            (click)="$event.stopPropagation(); nav.toggleFavorite(row.entry.id)"
                            [attr.aria-label]="nav.isFavorite(row.entry.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'"
                            [title]="(nav.isFavorite(row.entry.id) ? 'Retirer des favoris' : 'Ajouter aux favoris') + ' (Maj Entrée)'">
                      <k-icon name="star" [size]="14" [filled]="nav.isFavorite(row.entry.id)" />
                    </button>
                  }
                </div>
              }
            </div>
          }

          @if (mode !== 'inline') {
            <div class="help" aria-hidden="true">
              <span><kbd>↑</kbd><kbd>↓</kbd> choisir</span>
              <span><kbd>↵</kbd> ouvrir</span>
              <span><kbd>{{ modKey }}</kbd><kbd>↵</kbd> nouvel onglet</span>
              <span><kbd>Tab</kbd> compléter</span>
              <span><kbd>&#64;</kbd> rubrique</span>
              <span><kbd>⇧</kbd><kbd>↵</kbd> favori</span>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; position: relative; min-width: 0; }
    .box { display: flex; flex-direction: column; min-height: 0; }
    .field { display: flex; align-items: center; gap: 10px; color: var(--nav-muted); cursor: text; }
    .input-wrap { position: relative; flex: 1; min-width: 0; }
    .input-wrap input, .ghost { font: inherit; letter-spacing: normal; }
    .input-wrap input { width: 100%; background: transparent; border: 0; outline: none; color: var(--nav-fg-strong); padding: 0; position: relative; z-index: 1;
      box-shadow: none; border-radius: 0; }
    .input-wrap input::placeholder { color: var(--nav-muted); opacity: 1; }
    .ghost { position: absolute; inset: 0; color: var(--nav-muted); opacity: .6; white-space: pre; pointer-events: none; overflow: hidden; display: flex; align-items: center; }
    .ghost .typed { visibility: hidden; }
    .clear { background: none; border: 0; color: var(--nav-muted); cursor: pointer; display: inline-flex; padding: 4px; border-radius: 6px; }
    .clear:hover { color: var(--nav-fg-strong); }
    kbd { font: 600 10px var(--font-mono); padding: 1px 6px; min-width: 18px; text-align: center; border: 1px solid var(--border-strong); border-bottom-width: 2px;
      border-radius: 5px; color: var(--nav-fg); background: var(--bg-card); line-height: 16px; display: inline-block; }

    /* Champ de l'en-tête */
    .mode-dropdown .field { height: 38px; padding: 0 8px 0 12px; border-radius: 10px; border: 1px solid var(--border-strong); background: var(--bg-input);
      font-size: 13px; transition: border-color var(--tr-fast), box-shadow var(--tr-fast); }
    .mode-dropdown .field:hover { border-color: color-mix(in srgb, var(--primary) 60%, var(--border-strong)); }
    .mode-dropdown.open .field, .mode-dropdown .field:focus-within { border-color: var(--nav-focus); box-shadow: 0 0 0 3px var(--primary-glow); color: var(--nav-fg-strong); }
    .mode-dropdown input:focus-visible { outline: 2px solid transparent; }
    .mode-dropdown .panel { position: absolute; top: calc(100% + 8px); left: 50%; transform: translateX(-50%); width: min(720px, calc(100vw - 32px));
      background: var(--pop-bg); border: 1px solid var(--border-strong); border-radius: 14px; box-shadow: var(--shadow-lg); overflow: hidden; z-index: 70;
      animation: pop-in .12s ease-out; }
    @keyframes pop-in { from { opacity: 0; transform: translate(-50%, -4px); } }

    /* Feuille plein écran */
    .mode-sheet { height: 100%; }
    .mode-sheet .field { height: 54px; padding: 0 12px 0 16px; border-bottom: 1px solid var(--border); font-size: 16px; }
    .mode-sheet .panel { display: flex; flex-direction: column; min-height: 0; flex: 1; }
    .mode-sheet .results { flex: 1; max-height: none; }

    /* Dans une page (Accueil) */
    .mode-inline .field { height: 48px; padding: 0 14px; border: 1px solid var(--border-strong); border-radius: 12px; background: var(--bg-input); font-size: 15px; }
    .mode-inline .field:focus-within { border-color: var(--nav-focus); box-shadow: 0 0 0 3px var(--primary-glow); }
    .mode-inline .scopes { padding: 10px 0 0; border: 0; }
    .mode-inline .completions { padding: 8px 0 0; }
    .mode-inline .results { padding: 8px 0 0; max-height: none; }

    .scopes { display: flex; gap: 6px; padding: 10px 12px; border-bottom: 1px solid var(--border); overflow-x: auto; scrollbar-width: none;
      mask-image: linear-gradient(90deg, #000 92%, transparent); -webkit-mask-image: linear-gradient(90deg, #000 92%, transparent); }
    .scopes::-webkit-scrollbar { display: none; }
    .scope { flex: none; height: 26px; display: inline-flex; align-items: center; gap: 6px; padding: 0 10px; border-radius: 999px; font: inherit; font-size: 12px;
      font-weight: 500; color: var(--nav-fg); border: 1px solid var(--border); background: transparent; cursor: pointer; white-space: nowrap; }
    .scope:hover { color: var(--nav-fg-strong); border-color: var(--border-strong); }
    .scope .d, .group .d { width: 7px; height: 7px; border-radius: 50%; background: var(--acc); flex: none; }
    .scope.on { border-color: var(--nav-focus); color: var(--nav-fg-strong); background: var(--primary-glow); font-weight: 600; }

    .completions { display: flex; gap: 6px; padding: 8px 12px 0; flex-wrap: wrap; }
    .completions button { font: inherit; font-size: 11.5px; padding: 2px 9px; border-radius: 999px; border: 1px dashed var(--border-strong); color: var(--nav-fg);
      background: none; cursor: pointer; }
    .completions button:hover { border-color: var(--nav-focus); color: var(--nav-fg-strong); }

    .results { max-height: min(56vh, 440px); overflow-y: auto; padding: 6px; }
    .group { display: flex; align-items: center; gap: 8px; font-size: 10.5px; font-weight: 700; letter-spacing: .8px; text-transform: uppercase;
      color: var(--pop-muted); padding: 10px 8px 4px; }
    .mode-inline .group { color: var(--nav-muted); }
    .row { display: flex; align-items: center; gap: 12px; padding: 7px 8px; border-radius: 10px; cursor: pointer; }
    .row.sel { background: var(--acc-tint); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--acc) 40%, transparent); }
    .tile { width: 30px; height: 30px; border-radius: 9px; display: inline-flex; align-items: center; justify-content: center; flex: none;
      background: var(--acc-tint); color: var(--acc-ink); }
    .r-main { display: flex; flex-direction: column; min-width: 0; flex: 1; }
    .r-label { font-size: 13.5px; font-weight: 600; color: var(--nav-fg-strong); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .r-label mark { background: color-mix(in srgb, var(--primary) 30%, transparent); color: inherit; border-radius: 3px; padding: 0 1px; }
    .r-sub { font-size: 11.5px; color: var(--pop-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mode-inline .r-sub { color: var(--nav-muted); }
    .kind { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px; color: var(--pop-muted); border: 1px solid var(--border-strong);
      border-radius: 999px; padding: 1px 7px; flex: none; }
    .kind[data-kind="action"] { color: var(--nav-create); border-color: color-mix(in srgb, var(--nav-create) 50%, transparent); }
    .star { background: none; border: 0; color: var(--pop-muted); cursor: pointer; padding: 4px; border-radius: 6px; display: inline-flex; flex: none; }
    .star:hover { color: var(--nav-fg-strong); }
    .star.on { color: var(--nav-active-fg); }
    .add-hint { display: inline-flex; align-items: center; gap: 3px; font-size: 11.5px; font-weight: 600; color: var(--nav-active-fg); flex: none; }
    .empty { display: flex; flex-direction: column; gap: 4px; padding: 18px 10px; color: var(--pop-muted); font-size: 13px; }
    .empty b { color: var(--nav-fg-strong); }
    .help { display: flex; flex-wrap: wrap; gap: 14px; padding: 9px 14px; border-top: 1px solid var(--border); font-size: 11.5px; color: var(--pop-muted);
      background: color-mix(in srgb, var(--bg-app) 30%, transparent); }
    .help span { display: inline-flex; gap: 4px; align-items: center; }
    @media (max-width: 1023.98px) { .kbd-k { display: none; } }
  `],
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
