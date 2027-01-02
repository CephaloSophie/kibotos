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
import { ChangeDetectionStrategy, type AfterViewInit, ChangeDetectorRef, Component, ElementRef, NgZone, type OnDestroy, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../shared/components/icon.component';
import { NavigationService } from '../services/navigation.service';
import { MenuPopover } from '../services/popover';
import { DragReorder } from '../services/drag-reorder';
import { favoritesOverflow } from '../domain/nav-prefs';
import { relativeTime } from '../domain/nav-views';
import type { NavEntry } from '../domain/nav-types';

const GAP = 4;

@Component({
  selector: 'k-fav-bar',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { '[style.--fav-gap.px]': 'gap' },
  imports: [RouterLink, IconComponent],
  templateUrl: './fav-bar.component.html',
  styleUrl: './fav-bar.component.scss',
})
export class FavBarComponent implements AfterViewInit, OnDestroy {
  /** L'écart entre deux puces : le style et le calcul du débordement lisent la même valeur. */
  readonly gap = GAP;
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
