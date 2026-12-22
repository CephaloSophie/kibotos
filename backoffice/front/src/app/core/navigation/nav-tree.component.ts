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
import { ChangeDetectorRef, Component, ElementRef, Input, computed, effect, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { IconComponent } from '../../shared/components/icon.component';
import { NavigationService } from './navigation.service';
import { menuChildren, itemActions, type NavChild, type NavEntry, type NavItem, type NavSection } from './nav-model';
import { nextTreeFocus, typeahead, type TreeRow } from './tree-keys';
import { menuStep } from './nav-keys';
import { DragReorder } from './drag-reorder';

interface ContextMenu { key: string; x: number; y: number; entry: NavEntry; actions: NavEntry[] }

@Component({
  selector: 'k-nav-tree',
  imports: [RouterLink, NgTemplateOutlet, IconComponent],
  template: `
    <ul role="tree" class="tree" (click)="onClick($event)" [attr.aria-label]="only ? 'Pages de ' + (onlySection()?.label ?? '') : 'Rubriques du back-office'"
        (keydown)="onKey($event)" (focusin)="onFocusIn($event)" (contextmenu)="onContextMenu($event)">
      @if (!only) {
        <li role="treeitem" class="sec fav" aria-level="1" [attr.aria-expanded]="favOpen()" data-key="fav" [attr.tabindex]="tab('fav')"
            data-testid="nav-section-favorites">
          <div class="sec-row" (click)="toggle('fav')" title="Mes favoris">
            <span class="tile"><k-icon name="star" [size]="14" [filled]="true" /></span>
            <span class="sec-label">Mes favoris</span>
            @if (!favOpen()) { <span class="count" [title]="nav.favorites().length + ' favoris'">{{ nav.favorites().length }}</span> }
            <span class="chev"><k-icon name="chevron-right" [size]="14" /></span>
          </div>
          @if (favOpen()) {
            <ul role="group" class="pages favs">
              @if (!nav.favoriteEntries().length) {
                <li role="none" class="fav-empty">Ajoutez vos pages avec ☆ — elles apparaissent ici et dans la barre du haut.</li>
              }
              @for (e of nav.favoriteEntries(); track e.id; let i = $index) {
                <li role="treeitem" aria-level="2" [attr.data-key]="'fav:' + e.id" [attr.tabindex]="tab('fav:' + e.id)"
                    aria-description="Alt + flèches : déplacer, F : retirer des favoris"
                    [class.drop-before]="dropSlot() === i" [class.drop-after]="dropSlot() === nav.favoriteEntries().length && i === nav.favoriteEntries().length - 1">
                  <div class="line acc" [style.--acc]="e.sectionColor" [class.active]="nav.activeId() === e.id"
                       (pointerdown)="drag.down($event, i)" (click)="drag.click($event)">
                    <span class="grip" aria-hidden="true"><k-icon name="grip-vertical" [size]="13" /></span>
                    <a class="row" [routerLink]="e.path" [queryParams]="e.query ?? {}" tabindex="-1" draggable="false"
                       [attr.aria-current]="nav.activeId() === e.id ? 'page' : null" [title]="e.label + ' — ' + e.sectionLabel">
                      <span class="dot" [title]="e.sectionLabel"></span>
                      <span class="ic"><k-icon [name]="e.icon" [size]="16" /></span>
                      <span class="label">{{ nav.chipLabel(e) }}</span>
                    </a>
                    <span class="tools">
                      <button type="button" class="tool star on" tabindex="-1" (click)="nav.toggleFavorite(e.id)" aria-label="Retirer des favoris" title="Retirer des favoris (F)">
                        <k-icon name="star" [size]="13" [filled]="true" />
                      </button>
                    </span>
                  </div>
                </li>
              }
            </ul>
          }
        </li>
        @for (s of sections(); track s.id) {
          <li role="treeitem" class="sec acc" aria-level="1" [style.--acc]="s.color || 'var(--primary)'" [class.current]="activeSection() === s.id"
              [attr.aria-expanded]="nav.isSectionOpen(s.id)" [attr.data-key]="'sec:' + s.id" [attr.data-section]="s.id"
              [attr.tabindex]="tab('sec:' + s.id)" [attr.data-testid]="'nav-section-' + s.id">
            <div class="sec-row" (click)="toggle('sec:' + s.id)" [title]="s.label + (s.description ? ' — ' + s.description : '')">
              <span class="tile"><k-icon [name]="s.icon" [size]="14" /></span>
              <span class="sec-label">{{ s.label }}</span>
              @if (activeSection() === s.id) { <span class="here-dot" title="Vous êtes dans cette rubrique" aria-hidden="true"></span> }
              @if (!nav.isSectionOpen(s.id)) { <span class="count" [title]="s.items.length + ' pages'">{{ s.items.length }}</span> }
              <span class="chev" [attr.aria-hidden]="true"><k-icon name="chevron-right" [size]="14" /></span>
            </div>
            <!-- Rubrique en cours repliée : où l'on est reste écrit sous son nom. -->
            @if (activeSection() === s.id && !nav.isSectionOpen(s.id) && here(); as h) {
              <a class="here" [routerLink]="h.path" [queryParams]="h.query" tabindex="-1" data-testid="nav-here" [title]="'Vous êtes ici : ' + h.text">
                <k-icon [name]="h.icon" [size]="13" /><span>{{ h.text }}</span>
              </a>
            }
            @if (nav.isSectionOpen(s.id)) {
              <ul role="group" class="pages">
                @for (item of s.items; track item.id) {
                  <ng-container [ngTemplateOutlet]="page" [ngTemplateOutletContext]="{ $implicit: item, level: 2 }" />
                }
              </ul>
            }
          </li>
        }
      } @else {
        @for (item of onlySection()?.items ?? []; track item.id) {
          <ng-container [ngTemplateOutlet]="page" [ngTemplateOutletContext]="{ $implicit: item, level: 1 }" />
        }
      }
    </ul>

    <ng-template #page let-item let-level="level">
      <li role="treeitem" [attr.aria-level]="level" [attr.data-key]="'item:' + item.id" [attr.tabindex]="tab('item:' + item.id)"
          [attr.aria-expanded]="subs(item).length ? nav.isItemOpen(item.id) : null" [attr.aria-description]="keysHint(item)">
        <div class="line acc" [style.--acc]="colorOf(item)" [class.active]="activeItem() === item.id && !activeChild()"
             [class.within]="activeItem() === item.id && !!activeChild()">
          <a class="row" [routerLink]="item.path" tabindex="-1" [attr.data-testid]="'nav-item-' + item.id"
             [class.active]="activeItem() === item.id && !activeChild()" [class.within]="activeItem() === item.id"
             [attr.aria-current]="activeItem() === item.id && !activeChild() ? 'page' : null"
             [title]="item.label + (item.description ? ' — ' + item.description : '')">
            <span class="ic"><k-icon [name]="item.icon" [size]="16" /></span>
            <span class="label">{{ item.label }}</span>
          </a>
          <span class="tools">
            <button type="button" class="tool star" [class.on]="nav.isFavorite(item.id)" tabindex="-1" (click)="nav.toggleFavorite(item.id)"
                    [attr.data-testid]="'nav-star-' + item.id" [attr.aria-label]="(nav.isFavorite(item.id) ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') + item.label"
                    [title]="(nav.isFavorite(item.id) ? 'Retirer des favoris' : 'Ajouter aux favoris') + ' (F)'">
              <k-icon name="star" [size]="13" [filled]="nav.isFavorite(item.id)" />
            </button>
            @if (actions(item); as acts) {
              @if (acts.length === 1) {
                <a class="tool" tabindex="-1" [routerLink]="acts[0].path" [attr.data-testid]="'nav-create-' + item.id"
                   [attr.aria-label]="acts[0].label" [title]="acts[0].label + ' (N)'"><k-icon name="plus" [size]="14" /></a>
              } @else if (acts.length > 1) {
                <button type="button" class="tool" tabindex="-1" [attr.data-testid]="'nav-create-' + item.id" aria-haspopup="menu"
                        (click)="openContext('item:' + item.id, $event)" title="Créer… (N)" aria-label="Créer…"><k-icon name="plus" [size]="14" /></button>
              }
            }
          </span>
          @if (subs(item).length) {
            <button type="button" class="subchev" tabindex="-1" (click)="toggle('item:' + item.id)" [attr.data-testid]="'nav-subchev-' + item.id"
                    [attr.aria-label]="(nav.isItemOpen(item.id) ? 'Masquer' : 'Afficher') + ' les onglets et vues de ' + item.label"
                    [title]="(nav.isItemOpen(item.id) ? 'Masquer' : 'Afficher') + ' — ' + subs(item).length + ' onglets ou vues'">
              @if (!nav.isItemOpen(item.id)) { <span class="subcount">{{ subs(item).length }}</span> }
              <k-icon name="chevron-right" [size]="13" />
            </button>
          }
        </div>
        <!-- Onglet en cours d'une page repliée : écrit dessous, sans la déplier. -->
        @if (activeItem() === item.id && activeChild() && !nav.isItemOpen(item.id)) {
          <a class="here here--tab" [style.--acc]="colorOf(item)" [routerLink]="hereChild(item)?.path" [queryParams]="hereChild(item)?.query ?? {}"
             tabindex="-1" data-testid="nav-here-chip" [title]="'Onglet en cours : ' + childLabel(item)">
            <span class="bullet on" aria-hidden="true"></span><span>{{ childLabel(item) }}</span>
          </a>
        }
        @if (subs(item).length && nav.isItemOpen(item.id)) {
          <ul role="group" class="subs" [class.within]="activeItem() === item.id" [style.--acc]="colorOf(item)">
            @for (c of subs(item); track c.id) {
              <li role="treeitem" [attr.aria-level]="level + 1" [attr.data-key]="'sub:' + c.id" [attr.tabindex]="tab('sub:' + c.id)"
                  aria-description="F : favori">
                <a class="sub acc" [style.--acc]="colorOf(item)" [routerLink]="c.path" [queryParams]="c.query ?? {}" tabindex="-1"
                   [class.active]="activeChild() === c.id" [attr.aria-current]="activeChild() === c.id ? 'page' : null"
                   [attr.data-testid]="'nav-sub-' + c.id" [title]="c.label + (c.kind === 'tab' ? ' (onglet)' : ' (vue)')">
                  <span class="bullet" aria-hidden="true"></span>
                  <span class="sub-label">{{ c.shortLabel ?? c.label }}</span>
                  @if (nav.isFavorite(c.id)) { <k-icon class="sub-star" name="star" [size]="11" [filled]="true" /> }
                </a>
              </li>
            }
          </ul>
        }
      </li>
    </ng-template>

    @if (context(); as m) {
      <div class="ctx" role="menu" [attr.aria-label]="'Actions : ' + m.entry.label" [style.left.px]="m.x" [style.top.px]="m.y"
           (keydown)="onContextKey($event)" data-testid="nav-context-menu">
        <button type="button" role="menuitem" class="mi" (click)="contextFavorite()">
          <k-icon name="star" [size]="14" [filled]="nav.isFavorite(m.entry.id)" />{{ nav.isFavorite(m.entry.id) ? 'Retirer des favoris' : 'Ajouter aux favoris' }}<kbd>F</kbd>
        </button>
        @for (a of m.actions; track a.id) {
          <button type="button" role="menuitem" class="mi" (click)="contextOpen(a)"><k-icon name="plus" [size]="14" />{{ a.label }}<kbd>N</kbd></button>
        }
        <button type="button" role="menuitem" class="mi" (click)="contextNewTab()"><k-icon name="external" [size]="14" />Ouvrir dans un nouvel onglet</button>
      </div>
    }
  `,
  styles: [`
    :host { display: block; position: relative; }
    .tree, .tree ul { list-style: none; margin: 0; padding: 0; }
    li[role="treeitem"] { outline: none; }
    li[role="treeitem"]:focus-visible > .sec-row,
    li[role="treeitem"]:focus-visible > .line,
    li[role="treeitem"]:focus-visible > .sub { outline: 2px solid var(--nav-focus); outline-offset: -2px; }

    /* N1 — Rubrique */
    .sec + .sec { margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--nav-sep); }
    .sec-row { height: var(--nav-sec-h); display: flex; align-items: center; gap: 10px; padding: 0 8px; border-radius: 8px; cursor: pointer;
      color: var(--nav-fg); user-select: none; }
    .sec-row:hover { background: var(--nav-hover-bg); color: var(--nav-fg-strong); }
    .tile { width: 24px; height: 24px; border-radius: 7px; display: inline-flex; align-items: center; justify-content: center; flex: none;
      background: var(--acc-tint); color: var(--acc-ink); }
    .sec-label { flex: 1; min-width: 0; font-size: 13px; font-weight: 650; letter-spacing: .1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sec[aria-expanded="true"] > .sec-row { color: var(--nav-fg-strong); }
    .sec.current > .sec-row .tile { background: var(--acc); color: var(--on-acc); box-shadow: 0 0 0 3px var(--acc-tint); }
    /* Rubrique EN COURS : fond teinté, nom à la couleur de la rubrique, point « ici ». */
    .sec.current > .sec-row { background: color-mix(in srgb, var(--acc) 10%, transparent); color: var(--nav-fg-strong); }
    .sec.current > .sec-row .sec-label { color: var(--acc-ink); }
    .here-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--acc); flex: none; box-shadow: 0 0 0 3px var(--acc-tint); }
    .here { display: flex; align-items: center; gap: 6px; margin: 2px 0 2px 42px; padding: 3px 8px; border-radius: 6px; font-size: 12px; font-weight: 600;
      color: var(--acc-ink); background: var(--acc-tint); text-decoration: none; min-width: 0; }
    .here span { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .here:hover { filter: brightness(1.08); }
    .count { font-size: 11px; font-weight: 600; color: var(--nav-muted); min-width: 16px; text-align: right; font-variant-numeric: tabular-nums; }
    .chev { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 24px; margin-right: -4px; border-radius: 6px;
      color: var(--nav-muted); transition: transform var(--tr-fast); }
    .sec-row:hover .chev { color: var(--nav-fg-strong); background: var(--nav-hover-bg); }
    .sec[aria-expanded="true"] > .sec-row .chev { transform: rotate(90deg); }
    .fav .tile { background: color-mix(in srgb, var(--primary) 18%, transparent); color: var(--nav-active-fg); }

    /* N2 — Page */
    .pages { padding: 2px 0; }
    .line { position: relative; height: var(--nav-row-h); display: flex; align-items: center; gap: 2px; padding: 0 4px 0 0; border-radius: 8px;
      color: var(--nav-fg); margin: 2px 0; }
    .row { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; gap: 10px; padding-left: 11px; color: inherit;
      font-size: 13.5px; font-weight: 500; text-decoration: none; }
    .row:hover { color: inherit; }
    .ic { display: inline-flex; justify-content: center; width: 18px; flex: none; color: var(--nav-muted); }
    .label { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .line:hover { background: var(--nav-hover-bg); color: var(--nav-fg-strong); }
    .line:hover .ic { color: var(--nav-fg-strong); }
    .line.active { background: var(--acc-tint); color: var(--nav-fg-strong); }
    .line.active .row { font-weight: 650; }
    .line.active .ic { color: var(--acc-ink); }
    .line.active::before { content: ''; position: absolute; left: -8px; top: 6px; bottom: 6px; width: 3px; border-radius: 0 3px 3px 0; background: var(--acc); }
    .line.within { color: var(--nav-fg-strong); background: color-mix(in srgb, var(--acc) 7%, transparent); }
    .line.within .row { font-weight: 650; }
    .line.within .ic { color: var(--acc-ink); }
    .line.within::before { content: ''; position: absolute; left: -8px; top: 6px; bottom: 6px; width: 3px; border-radius: 0 3px 3px 0;
      background: color-mix(in srgb, var(--acc) 55%, transparent); }
    .here--tab { margin: 0 4px 4px 38px; font-weight: 650; }
    .bullet.on { background: var(--acc); box-shadow: 0 0 0 3px color-mix(in srgb, var(--acc) 25%, transparent); opacity: 1; }
    .tools { display: none; align-items: center; gap: 2px; flex: none; }
    .line:hover .tools, .line.active .tools, li:focus-visible > .line .tools, .line:focus-within .tools { display: inline-flex; }
    .tool { width: 22px; height: 22px; display: inline-flex; align-items: center; justify-content: center; border-radius: 6px; flex: none;
      color: var(--nav-muted); background: none; border: 0; padding: 0; cursor: pointer; }
    .tool:hover { background: var(--nav-hover-bg); color: var(--nav-fg-strong); }
    .tool.star.on { color: var(--nav-active-fg); }
    /* Flèche de dépliage : zone large (toute la flèche et son compteur), toujours visible. */
    .subchev { min-width: 28px; height: 26px; display: inline-flex; align-items: center; justify-content: center; gap: 2px; flex: none; color: var(--nav-muted);
      background: none; border: 0; padding: 0 3px; border-radius: 6px; cursor: pointer; }
    .subchev k-icon { display: inline-flex; transition: transform var(--tr-fast); }
    .subchev:hover { color: var(--nav-fg-strong); background: var(--nav-hover-bg); }
    li[aria-expanded="true"] > .line .subchev k-icon { transform: rotate(90deg); }
    .subcount { font-size: 10.5px; font-weight: 650; font-variant-numeric: tabular-nums; }

    /* N3 — Onglet / vue : un filet d'arborescence relie chaque onglet à sa page ; puce pleine = onglet en cours. */
    .subs { position: relative; margin: 1px 0 6px; }
    .subs::before { content: ''; position: absolute; left: 20px; top: -2px; bottom: 14px; width: 1.5px; border-radius: 1px; background: var(--nav-guide); }
    .subs.within::before { background: color-mix(in srgb, var(--acc) 45%, var(--nav-guide)); }
    .sub { position: relative; height: var(--nav-sub-h); display: flex; align-items: center; gap: 8px; margin: 1px 4px 1px 30px; padding: 0 8px;
      border-radius: 6px; color: var(--nav-muted); font-size: 12.5px; font-weight: 500; white-space: nowrap; text-decoration: none; }
    .sub::before { content: ''; position: absolute; left: -10px; top: 50%; width: 9px; height: 1.5px; background: var(--nav-guide); }
    .subs.within .sub::before { background: color-mix(in srgb, var(--acc) 45%, var(--nav-guide)); }
    .bullet { width: 6px; height: 6px; border-radius: 50%; flex: none; box-shadow: inset 0 0 0 1.5px currentColor; opacity: .7; }
    .sub-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .sub:hover { color: var(--nav-fg-strong); background: var(--nav-hover-bg); }
    .sub:hover .bullet { opacity: 1; }
    .sub.active { color: var(--nav-fg-strong); background: var(--acc-tint); font-weight: 650; }
    .sub.active::before { background: var(--acc); height: 2px; }
    .sub.active .bullet { background: var(--acc); box-shadow: 0 0 0 3px color-mix(in srgb, var(--acc) 25%, transparent); opacity: 1; }
    .sub-star { color: var(--nav-active-fg); flex: none; }

    /* Favoris */
    .favs .row { padding-left: 4px; gap: 8px; }
    .favs .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--acc); flex: none; }
    .favs .ic { color: var(--acc-ink); }
    .grip { display: inline-flex; width: 12px; margin-left: 2px; color: var(--nav-muted); opacity: 0; cursor: grab; flex: none; }
    .favs .line:hover .grip, li:focus-visible > .line .grip { opacity: 1; }
    .favs .line { touch-action: none; }
    .favs li.drop-before > .line { box-shadow: 0 -2px 0 var(--primary); }
    .favs li.drop-after > .line { box-shadow: 0 2px 0 var(--primary); }
    .fav-empty { font-size: 12px; line-height: 1.45; color: var(--nav-muted); padding: 6px 10px 8px 42px; }

    /* Menu contextuel */
    .ctx { position: fixed; z-index: 80; min-width: 240px; padding: 6px; background: var(--pop-bg); border: 1px solid var(--border-strong);
      border-radius: 12px; box-shadow: var(--shadow-lg); display: flex; flex-direction: column; }
    .mi { display: flex; align-items: center; gap: 10px; height: 34px; padding: 0 10px; border-radius: 8px; font: inherit; font-size: 13px;
      color: var(--nav-fg-strong); background: none; border: 0; text-align: left; cursor: pointer; }
    .mi:hover, .mi:focus-visible { background: var(--nav-hover-bg); }
    .mi:focus-visible { outline: 2px solid var(--nav-focus); outline-offset: -2px; }
    .mi kbd { margin-left: auto; font: 600 10px var(--font-mono); padding: 0 5px; border: 1px solid var(--border-strong); border-radius: 4px; color: var(--pop-muted); }
  `],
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
  readonly context = signal<ContextMenu | null>(null);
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
    const rows: TreeRow[] = [];
    const pushItem = (item: NavItem, level: number, parentId: string | null) => {
      const subs = menuChildren(item);
      const open = subs.length > 0 && (all || this.nav.isItemOpen(item.id));
      rows.push({ id: `item:${item.id}`, level, expandable: subs.length > 0, expanded: open, parentId, label: item.label });
      if (open) for (const c of subs) rows.push({ id: `sub:${c.id}`, level: level + 1, expandable: false, expanded: false, parentId: `item:${item.id}`, label: c.shortLabel ?? c.label });
    };
    if (this.only) {
      for (const item of this.onlySection()?.items ?? []) pushItem(item, 1, null);
      return rows;
    }
    const favOpen = this.favOpen();
    rows.push({ id: 'fav', level: 1, expandable: true, expanded: favOpen, parentId: null, label: 'Mes favoris' });
    if (favOpen) for (const e of this.nav.favoriteEntries()) rows.push({ id: `fav:${e.id}`, level: 2, expandable: false, expanded: false, parentId: 'fav', label: this.nav.chipLabel(e) });
    for (const s of this.sections()) {
      const open = all || this.nav.isSectionOpen(s.id);
      rows.push({ id: `sec:${s.id}`, level: 1, expandable: true, expanded: open, parentId: null, label: s.label });
      if (open) for (const item of s.items) pushItem(item, 2, `sec:${s.id}`);
    }
    return rows;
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
  onKey(event: KeyboardEvent): void {
    const li = (event.target as HTMLElement).closest<HTMLElement>('li[role="treeitem"]');
    const key = li?.dataset['key'];
    if (!key || event.target !== li) return; // une touche dans le menu contextuel ne concerne pas l'arbre
    const plain = !event.ctrlKey && !event.metaKey && !event.altKey;

    // Favoris : Alt ↑ ↓ réordonne, Suppr retire.
    if (key.startsWith('fav:')) {
      const id = key.slice(4);
      const at = this.nav.favorites().indexOf(id);
      if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        event.preventDefault();
        this.nav.moveFavorite(id, at + (event.key === 'ArrowUp' ? -1 : 1));
        this.cdr.detectChanges();
        this.focusRow(key);
        return;
      }
      if (event.key === 'Delete' && plain) { event.preventDefault(); this.nav.removeFavorite(id); this.focusRow('fav'); return; }
    }
    if ((event.shiftKey && event.key === 'F10') || event.key === 'ContextMenu') {
      event.preventDefault();
      const r = li.getBoundingClientRect();
      this.showContext(key, r.left + 40, r.bottom);
      return;
    }
    if (!plain && event.key !== 'Enter') return;
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); this.openRow(key, true); return; }

    const move = nextTreeFocus(this.rows(), key, event.key);
    if (move) {
      event.preventDefault();
      if (move.toggle) this.toggle(move.toggle);
      if (move.open) this.openRow(move.open);
      this.focusRow(move.focusId);
      return;
    }
    if (event.key.length !== 1 || event.shiftKey && event.key !== '*') return;
    const now = Date.now();
    const typing = now - this.typedAt < 600 && this.typed.length > 0;
    const k = event.key.toLowerCase();
    if (!typing && k === '*') { event.preventDefault(); this.nav.expandAllSections(); return; }
    if (!typing && k === 'f') {
      event.preventDefault();
      const entry = this.entryOf(key);
      if (entry) this.nav.toggleFavorite(entry.id);
      return;
    }
    if (!typing && k === 'n') {
      event.preventDefault();
      const entry = this.entryOf(key);
      const item = entry?.kind === 'page' ? entry : entry?.parentId ? this.nav.entry(entry.parentId) : null;
      const acts = (item?.actionIds ?? []).map((id) => this.nav.entry(id)).filter((e): e is NavEntry => !!e);
      if (acts.length === 1) this.nav.open(acts[0]!);
      else if (acts.length > 1) { const r = li.getBoundingClientRect(); this.showContext(key, r.left + 40, r.bottom); }
      return;
    }
    if (/^[\p{L}\p{N} ]$/u.test(event.key)) {
      event.preventDefault();
      this.typed = typing ? this.typed + k : k;
      this.typedAt = now;
      const target = typeahead(this.buildRows(true), key, this.typed);
      if (!target) return;
      this.reveal(target);
      this.focusRow(target);
    }
  }

  /** Déplie ce qu'il faut pour qu'une ligne trouvée par frappe directe soit visible. */
  private reveal(key: string): void {
    if (this.rows().some((r) => r.id === key)) return;
    const all = this.buildRows(true);
    let row = all.find((r) => r.id === key);
    const chain: string[] = [];
    while (row?.parentId) { chain.unshift(row.parentId); row = all.find((r) => r.id === row!.parentId); }
    for (const p of chain) if (!this.rows().find((r) => r.id === p)?.expanded) this.toggle(p);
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

  private showContext(key: string, x: number, y: number): void {
    const entry = this.entryOf(key);
    if (!entry) return;
    const item = entry.kind === 'page' ? entry : null;
    const actions = (item?.actionIds ?? []).map((id) => this.nav.entry(id)).filter((e): e is NavEntry => !!e);
    this.context.set({ key, entry, actions, x: Math.min(x, window.innerWidth - 260), y: Math.min(y, window.innerHeight - 160) });
    setTimeout(() => {
      this.host.nativeElement.querySelector<HTMLElement>('.ctx .mi')?.focus();
      document.addEventListener('pointerdown', this.outside, { capture: true });
    });
  }

  private readonly outside = (event: Event): void => {
    if ((event.target as HTMLElement).closest('.ctx')) return;
    this.closeContext(false);
  };

  closeContext(restoreFocus = true): void {
    const m = this.context();
    document.removeEventListener('pointerdown', this.outside, { capture: true });
    this.context.set(null);
    if (m && restoreFocus) this.focusRow(m.key);
  }

  onContextKey(event: KeyboardEvent): void {
    const items = [...this.host.nativeElement.querySelectorAll<HTMLElement>('.ctx .mi')];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = menuStep(items.length, at, event.key);
    if (next !== null) { event.preventDefault(); items[next]?.focus(); return; }
    if (event.key === 'Escape' || event.key === 'Tab') { event.preventDefault(); event.stopPropagation(); this.closeContext(); }
  }

  contextFavorite(): void {
    const m = this.context();
    if (m) this.nav.toggleFavorite(m.entry.id);
    this.closeContext();
  }

  contextOpen(entry: NavEntry): void {
    this.closeContext(false);
    this.nav.open(entry);
  }

  contextNewTab(): void {
    const m = this.context();
    this.closeContext();
    if (m) this.nav.openInNewTab(m.entry);
  }

  /** Utilisé par le rail : focus sur la première ligne du volet. */
  focusFirst(): void {
    const first = this.rows()[0];
    if (first) this.focusRow(first.id);
  }
}
