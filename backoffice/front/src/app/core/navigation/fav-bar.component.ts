/* =============================================================================
 * NAVIGATION · fav-bar.component.ts — La barre de favoris (rangée 2 de l'en-tête).
 * -----------------------------------------------------------------------------
 * Le menu PERSONNEL de l'admin : il le compose, l'ordonne, l'atteint
 * au clavier.
 *
 *   ⊞ Rubriques ▾ │ ★ [puce] [puce] … [+N ▾] │ 🕘 Récents ▾  ⚙
 *
 *   • « Rubriques » ouvre le méga-menu (Alt+R) ;
 *   • puces : icône en couleur de rubrique + libellé (« Messagerie › Support »
 *     pour une sous-entrée) ; puce de la page courante teintée ;
 *   • DÉBORDEMENT mesuré (`favoritesOverflow`, pur et testé, dans un
 *     `ResizeObserver` regroupé en `requestAnimationFrame`) : ce qui ne tient
 *     pas passe dans « +N », jamais de puce coupée ;
 *   • réordonner : glisser-déposer (indicateur d'insertion) ou Alt ← → ;
 *     Suppr retire (toast « Annuler ») ; ← → passent d'un élément à l'autre
 *     (un seul arrêt de tabulation pour toute la barre) ;
 *   • « Récents » : les 8 dernières pages ; ⚙ : « Gérer mes favoris » ;
 *   • sans favori : 4 SUGGESTIONS en pointillés — un clic les AJOUTE.
 * ========================================================================== */
import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, NgZone, OnDestroy, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../shared/components/icon.component';
import { NavigationService } from './navigation.service';
import { MenuPopover } from './popover';
import { DragReorder } from './drag-reorder';
import { favoritesOverflow } from './nav-prefs';
import { relativeTime } from './nav-views';
import type { NavEntry } from './nav-model';

const GAP = 4;

@Component({
  selector: 'k-fav-bar',
  imports: [RouterLink, IconComponent],
  template: `
    <div class="bar" role="toolbar" aria-label="Barre de favoris" data-testid="fav-bar" (keydown)="onKey($event)" (focusin)="onFocusIn($event)">
      <button type="button" class="bar-btn" [class.on]="nav.megaOpen()" [attr.aria-expanded]="nav.megaOpen()" aria-controls="nav-mega"
              (click)="toggleMega()" data-tb="mega" [attr.tabindex]="tab('mega')" title="Toutes les rubriques (Alt R)" data-testid="nav-mega-toggle">
        <k-icon name="grid" [size]="15" /><span class="txt">Rubriques</span><k-icon name="chevron-down" [size]="13" />
      </button>
      <span class="vsep" aria-hidden="true"></span>

      <div class="favs" #zone>
        @if (nav.favoriteEntries().length) {
          <span class="favs-label" #label title="Mes favoris" aria-hidden="true"><k-icon name="star" [size]="13" [filled]="true" /></span>
          @for (e of nav.favoriteEntries(); track e.id; let i = $index) {
            @if (dropSlot() === i) { <span class="drop-ind" aria-hidden="true"></span> }
            <a class="fav-chip acc" [style.--acc]="e.sectionColor" [routerLink]="e.path" [queryParams]="e.query ?? {}" draggable="false"
               [class.active]="nav.activeId() === e.id" [class.dragging]="dragFrom() === i && dropSlot() !== null" [hidden]="i >= visible()"
               [attr.aria-current]="nav.activeId() === e.id ? 'page' : null" [attr.data-tb]="'chip:' + e.id" [attr.tabindex]="tab('chip:' + e.id)"
               [title]="e.label + (i < 9 ? ' — G ' + (i + 1) : '')" [attr.data-testid]="'fav-chip-' + e.id"
               aria-description="Alt + flèches : déplacer, Suppr : retirer"
               (pointerdown)="drag.down($event, i)" (click)="drag.click($event)">
              <k-icon class="ic" [name]="e.icon" [size]="14" /><span>{{ nav.chipLabel(e) }}</span>
            </a>
          }
          @if (dropSlot() === nav.favoriteEntries().length) { <span class="drop-ind" aria-hidden="true"></span> }
          @if (hiddenCount() > 0) {
            <span class="more-wrap" #moreWrap>
              <button type="button" class="bar-btn more" [class.on]="moreOpen()" aria-haspopup="menu" [attr.aria-expanded]="moreOpen()"
                      (click)="toggleMore($event)" data-tb="more" [attr.tabindex]="tab('more')" data-testid="fav-more"
                      [attr.aria-label]="hiddenCount() + ' autres favoris'">+{{ hiddenCount() }}<k-icon name="chevron-down" [size]="13" /></button>
              @if (moreOpen()) {
                <div class="nav-pop nav-menu more-menu" [style.top.px]="morePos().top" [style.left.px]="morePos().left" role="menu" aria-label="Autres favoris" (keydown)="moreMenu.onKey($event)" data-testid="fav-more-menu">
                  <div class="nav-menu-title" role="presentation">Autres favoris</div>
                  @for (e of hiddenEntries(); track e.id) {
                    <button type="button" role="menuitem" class="nav-mi acc" [style.--acc]="e.sectionColor" (click)="openFrom(moreMenu, e)">
                      <span class="ic"><k-icon [name]="e.icon" [size]="15" /></span><span class="grow">{{ nav.chipLabel(e) }}</span>
                      @if (keyOf(e)) { <span class="hint">{{ keyOf(e) }}</span> }
                    </button>
                  }
                  <hr role="separator">
                  <button type="button" role="menuitem" class="nav-mi" (click)="manage(moreMenu)"><span class="ic"><k-icon name="settings" [size]="15" /></span>Gérer mes favoris…</button>
                </div>
              }
            </span>
          }
        } @else {
          <span class="fav-empty"><k-icon name="star" [size]="13" /> Vos favoris s'affichent ici. Suggestions :</span>
          @for (e of suggestions(); track e.id) {
            <button type="button" class="fav-chip sug acc" [style.--acc]="e.sectionColor" (click)="nav.toggleFavorite(e.id)" [attr.data-tb]="'sug:' + e.id"
                    [attr.tabindex]="tab('sug:' + e.id)" [title]="'Ajouter « ' + e.label + ' » aux favoris'" [attr.data-testid]="'fav-sug-' + e.id">
              <k-icon class="plus" name="plus" [size]="12" /><span>{{ e.kind === 'page' ? e.label : e.shortLabel }}</span>
            </button>
          }
        }
      </div>

      <span class="vsep" aria-hidden="true"></span>
      <span class="rec-wrap" #recWrap>
        <button type="button" class="bar-btn" [class.on]="recentsOpen()" aria-haspopup="menu" [attr.aria-expanded]="recentsOpen()" (click)="recentsMenu.toggle($event.detail === 0)"
                data-tb="recents" [attr.tabindex]="tab('recents')" title="Pages récentes" data-testid="recents-toggle">
          <k-icon name="history" [size]="15" /><span class="txt">Récents</span><k-icon name="chevron-down" [size]="13" />
        </button>
        @if (recentsOpen()) {
          <div class="nav-pop nav-menu recents" role="menu" aria-label="Pages récentes" (keydown)="recentsMenu.onKey($event)" data-testid="recents-menu">
            <div class="nav-menu-title" role="presentation">Pages récentes</div>
            @for (r of nav.recentEntries().slice(0, 8); track r.entry.id) {
              <button type="button" role="menuitem" class="nav-mi acc" [style.--acc]="r.entry.sectionColor" (click)="openFrom(recentsMenu, r.entry)">
                <span class="ic"><k-icon [name]="r.entry.icon" [size]="15" /></span>
                <span class="grow">{{ r.entry.label }}<small> · {{ r.entry.parentLabel ?? r.entry.sectionLabel }}</small></span>
                <span class="hint">{{ since(r.at) }}</span>
              </button>
            } @empty {
              <p class="none">Les pages que vous ouvrez s'afficheront ici.</p>
            }
            @if (nav.recentEntries().length) {
              <hr role="separator">
              <button type="button" role="menuitem" class="nav-mi" (click)="nav.clearRecents(); recentsMenu.close()"><span class="ic"><k-icon name="trash" [size]="15" /></span>Effacer</button>
            }
          </div>
        }
      </span>
      <button type="button" class="bar-btn icon" (click)="nav.openSurface('manager')" data-tb="manage" [attr.tabindex]="tab('manage')"
              title="Gérer mes favoris" aria-label="Gérer mes favoris" data-testid="fav-manage"><k-icon name="settings" [size]="15" /></button>

      <!-- Mesure des puces (largeur naturelle), hors de l'écran : la barre visible ne bouge jamais pour mesurer. -->
      <div class="measure" #measure aria-hidden="true">
        @for (e of nav.favoriteEntries(); track e.id) {
          <span class="fav-chip"><k-icon class="ic" [name]="e.icon" [size]="14" /><span>{{ nav.chipLabel(e) }}</span></span>
        }
        <span class="bar-btn more m-more">+{{ nav.favoriteEntries().length }}<k-icon name="chevron-down" [size]="13" /></span>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .bar { position: relative; height: var(--hd-row2); display: flex; align-items: center; gap: 6px; padding: 0 16px 0 14px;
      background: var(--bar-bg); border-top: 1px solid var(--border); }
    .bar-btn { height: 28px; display: inline-flex; align-items: center; gap: 7px; padding: 0 10px; border-radius: 8px; flex: none;
      font: inherit; font-size: 12.5px; font-weight: 600; color: var(--nav-fg); background: none; border: 0; cursor: pointer; white-space: nowrap; }
    .bar-btn:hover, .bar-btn.on { background: var(--nav-hover-bg); color: var(--nav-fg-strong); }
    .bar-btn.on { box-shadow: inset 0 0 0 1px var(--border-strong); }
    .bar-btn.icon { padding: 0 8px; }
    .vsep { width: 1px; height: 20px; background: var(--border-strong); margin: 0 6px; flex: none; }
    .favs { flex: 1; min-width: 0; display: flex; align-items: center; gap: ${GAP}px; overflow: hidden; height: 100%; }
    .favs-label { display: inline-flex; align-items: center; color: var(--nav-active-fg); margin-right: 2px; flex: none; }
    .fav-chip { height: 28px; flex: none; display: inline-flex; align-items: center; gap: 7px; padding: 0 10px 0 8px; border-radius: 8px;
      font: inherit; font-size: 12.5px; font-weight: 500; color: var(--nav-fg); border: 1px solid transparent; background: none;
      white-space: nowrap; text-decoration: none; cursor: pointer; user-select: none; touch-action: pan-y; line-height: normal; }
    .fav-chip .ic { color: var(--acc-ink); display: inline-flex; }
    .fav-chip:hover { background: var(--nav-hover-bg); color: var(--nav-fg-strong); }
    .fav-chip:focus-visible { outline-offset: -2px; }
    .fav-chip.active { background: var(--acc-tint); border-color: color-mix(in srgb, var(--acc) 45%, transparent); color: var(--nav-fg-strong); font-weight: 600; }
    .fav-chip.dragging { opacity: .35; }
    .fav-chip.sug { border: 1px dashed var(--border-strong); color: var(--nav-fg); }
    .fav-chip.sug .plus { color: var(--nav-active-fg); display: inline-flex; }
    .drop-ind { width: 2px; height: 24px; background: var(--primary); border-radius: 2px; flex: none; box-shadow: 0 0 8px var(--primary); }
    .fav-empty { display: inline-flex; align-items: center; gap: 8px; color: var(--nav-muted); font-size: 12.5px; white-space: nowrap; flex: none; }
    .more-wrap, .rec-wrap { position: relative; display: inline-flex; flex: none; }
    .more-menu { position: fixed; width: 300px; }
    .recents { top: calc(100% + 6px); right: 0; width: 340px; }
    .recents small { color: var(--pop-muted); font-size: 11.5px; }
    .none { font-size: 12.5px; color: var(--pop-muted); padding: 6px 10px 8px; margin: 0; }
    .measure { position: absolute; left: 0; top: 0; visibility: hidden; pointer-events: none; display: flex; gap: ${GAP}px; white-space: nowrap; height: 0; overflow: visible; }
    @media (max-width: 1023.98px) { .bar-btn .txt { display: none; } .bar { padding: 0 10px; } }
  `],
})
export class FavBarComponent implements AfterViewInit, OnDestroy {
  readonly nav = inject(NavigationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zoneNg = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);

  @ViewChild('zone') private zone?: ElementRef<HTMLElement>;
  @ViewChild('measure') private measure?: ElementRef<HTMLElement>;

  /** Nombre de puces affichées (le reste passe dans « +N »). */
  readonly visible = signal(99);
  readonly hiddenCount = computed(() => Math.max(0, this.nav.favoriteEntries().length - this.visible()));
  readonly hiddenEntries = computed(() => this.nav.favoriteEntries().slice(this.visible()));
  readonly suggestions = computed(() => this.nav.quickActions.slice(0, 4));

  readonly moreOpen = signal(false);
  /** Le menu « +N » est en position fixe : la zone des puces rogne ce qui dépasse. */
  readonly morePos = signal({ top: 0, left: 0 });
  readonly recentsOpen = signal(false);
  readonly moreMenu = MenuPopover.local(() => this.host.nativeElement.querySelector<HTMLElement>('.more-wrap') ?? this.host.nativeElement, this.moreOpen);
  readonly recentsMenu = MenuPopover.local(() => this.host.nativeElement.querySelector<HTMLElement>('.rec-wrap') ?? this.host.nativeElement, this.recentsOpen);

  /** Élément de la barre qui porte le seul arrêt de tabulation. */
  private readonly tbKey = signal('mega');
  readonly dropSlot = signal<number | null>(null);
  readonly dragFrom = signal(-1);
  private observer: ResizeObserver | null = null;
  private frame = 0;

  readonly drag = new DragReorder({
    axis: 'x',
    items: () => [...this.host.nativeElement.querySelectorAll<HTMLElement>('.favs > .fav-chip:not([hidden])')],
    onSlot: (slot, from) => { this.dropSlot.set(slot); this.dragFrom.set(from); },
    onDrop: (from, to) => {
      const id = this.nav.favorites()[from];
      if (id) this.nav.moveFavorite(id, to);
    },
  });

  constructor() {
    // Favoris ajoutés, retirés, renommés : on remesure.
    effect(() => { this.nav.favoriteEntries(); this.schedule(); });
  }

  ngAfterViewInit(): void {
    this.zoneNg.runOutsideAngular(() => {
      this.observer = new ResizeObserver(() => this.schedule());
      if (this.zone) this.observer.observe(this.zone.nativeElement);
    });
    // Les polices changent la largeur des puces une fois chargées.
    void document.fonts?.ready.then(() => this.schedule());
    this.schedule();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    cancelAnimationFrame(this.frame);
  }

  private schedule(): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.fit());
  }

  /** Combien de puces tiennent (décision pure : `favoritesOverflow`). */
  private fit(): void {
    const zone = this.zone?.nativeElement;
    const measure = this.measure?.nativeElement;
    if (!zone || !measure) return;
    const chips = [...measure.querySelectorAll<HTMLElement>('.fav-chip')];
    const more = measure.querySelector<HTMLElement>('.m-more');
    const label = zone.querySelector<HTMLElement>('.favs-label');
    const available = zone.clientWidth - (label ? label.offsetWidth + GAP + 2 : 0);
    const { visible } = favoritesOverflow(chips.map((c) => c.getBoundingClientRect().width), available, (more?.getBoundingClientRect().width ?? 48), GAP);
    if (visible !== this.visible()) this.zoneNg.run(() => this.visible.set(visible));
  }

  tab(key: string): number {
    return this.tbKey() === key ? 0 : -1;
  }

  keyOf(e: NavEntry): string | null {
    const i = this.nav.favorites().indexOf(e.id);
    return i >= 0 && i < 9 ? `G ${i + 1}` : null;
  }

  since(at: number): string { return relativeTime(at); }

  toggleMore(event: MouseEvent): void {
    const r = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.morePos.set({ top: r.bottom + 6, left: Math.max(8, Math.min(r.right - 300, window.innerWidth - 308)) });
    this.moreMenu.toggle(event.detail === 0);
  }

  toggleMega(): void {
    if (this.nav.megaOpen()) this.nav.closeSurface('mega'); else this.nav.openMega(null);
  }

  openFrom(menu: MenuPopover, entry: NavEntry): void {
    menu.close(false);
    this.nav.open(entry);
  }

  manage(menu: MenuPopover): void {
    menu.close(false);
    this.nav.openSurface('manager');
  }

  /* ── Clavier : un seul arrêt de tabulation, ← → entre les éléments ── */
  private stops(): HTMLElement[] {
    return [...this.host.nativeElement.querySelectorAll<HTMLElement>('.bar > [data-tb], .favs [data-tb], .rec-wrap > [data-tb]')]
      .filter((el) => !el.hidden && el.offsetParent !== null);
  }

  onFocusIn(event: FocusEvent): void {
    const key = (event.target as HTMLElement).getAttribute?.('data-tb');
    if (key) this.tbKey.set(key);
  }

  onKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    const key = target.getAttribute('data-tb');
    if (!key) return; // dans un menu ouvert : c'est lui qui gère
    const stops = this.stops();
    const at = stops.indexOf(target);
    if (key.startsWith('chip:')) {
      const id = key.slice(5);
      const i = this.nav.favorites().indexOf(id);
      if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault();
        this.nav.moveFavorite(id, i + (event.key === 'ArrowLeft' ? -1 : 1));
        // Rendu immédiat puis focus : la puce déplacée garde le focus d'une frappe à l'autre.
        this.cdr.detectChanges();
        this.focusKey(key);
        return;
      }
      if (event.key === 'Delete' && !event.altKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        const next = stops[at + 1]?.getAttribute('data-tb') ?? 'mega';
        this.nav.removeFavorite(id);
        setTimeout(() => this.focusKey(next.startsWith('chip:') || next === 'more' ? next : 'mega'));
        return;
      }
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    let next: HTMLElement | undefined;
    if (event.key === 'ArrowRight') next = stops[Math.min(stops.length - 1, at + 1)];
    else if (event.key === 'ArrowLeft') next = stops[Math.max(0, at - 1)];
    else if (event.key === 'Home') next = stops[0];
    else if (event.key === 'End') next = stops[stops.length - 1];
    if (next) { event.preventDefault(); next.focus(); }
  }

  private focusKey(key: string): void {
    this.tbKey.set(key);
    this.host.nativeElement.querySelector<HTMLElement>(`[data-tb="${CSS.escape(key)}"]`)?.focus();
  }
}
