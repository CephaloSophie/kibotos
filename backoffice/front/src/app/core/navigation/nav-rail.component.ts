/* =============================================================================
 * NAVIGATION · nav-rail.component.ts — Le menu RÉDUIT : une tuile par rubrique.
 * -----------------------------------------------------------------------------
 * Plus une icône par page (35, séparées par des traits presque
 * invisibles) : 11 tuiles de 40 × 40 — Favoris + les 10 rubriques. La tuile
 * de la rubrique en cours est pleine.
 *
 *   • survol (délai 120 ms, fermeture 300 ms après la sortie) ou clic /
 *     Entrée / → : VOLET de 280 px ancré à la tuile, avec titre, description
 *     et l'arbre de la rubrique (`<k-nav-tree [only]>` : même grammaire, ☆ et +) ;
 *   • un clic ÉPINGLE le volet jusqu'à la navigation ; Échap le ferme et rend
 *     le focus à la tuile ;
 *   • `role="menubar"` vertical, ↑ ↓ entre les tuiles (un seul arrêt de tabulation).
 * ========================================================================== */
import { Component, ElementRef, HostListener, computed, effect, inject, signal, untracked } from '@angular/core';
import { IconComponent } from '../../shared/components/icon.component';
import { NavigationService } from './navigation.service';
import { NavTreeComponent } from './nav-tree.component';
import { menuStep } from './nav-keys';

const FAVORITES = 'favorites';

@Component({
  selector: 'k-nav-rail',
  imports: [IconComponent, NavTreeComponent],
  template: `
    <ul class="rail" role="menubar" aria-orientation="vertical" aria-label="Rubriques" (keydown)="onKey($event)">
      @for (t of tiles(); track t.id; let i = $index) {
        <li role="none">
          <button type="button" role="menuitem" class="rail-tile acc" [style.--acc]="t.color" [class.current]="t.current" [class.open]="openId() === t.id"
                  [attr.aria-label]="t.label" aria-haspopup="true" [attr.aria-expanded]="openId() === t.id" [attr.tabindex]="i === focusIndex() ? 0 : -1"
                  [attr.data-testid]="'nav-rail-' + t.id" [title]="t.label"
                  (mouseenter)="hover(t.id)" (mouseleave)="leave()" (click)="pin(t.id)" (focus)="focusIndex.set(i)">
            <k-icon [name]="t.icon" [size]="19" [filled]="t.id === 'favorites'" />
          </button>
        </li>
        @if (i === 0) { <li role="separator" class="sep"></li> }
      }
    </ul>

    @if (openId(); as id) {
      <div class="flyout acc" role="group" [attr.aria-label]="flyoutTitle()" [style.--acc]="flyoutColor()" [style.top.px]="flyoutTop()"
           (mouseenter)="cancelClose()" (mouseleave)="leave()" (keydown)="onFlyoutKey($event)" data-testid="nav-flyout">
        <div class="fly-head">
          <span class="tile"><k-icon [name]="flyoutIcon()" [size]="16" [filled]="id === 'favorites'" /></span>
          <div><b>{{ flyoutTitle() }}</b>@if (flyoutDesc()) { <small>{{ flyoutDesc() }}</small> }</div>
        </div>
        @if (id === 'favorites') {
          <ul class="fav-list">
            @for (e of nav.favoriteEntries(); track e.id) {
              <li><a class="fav-link acc" [style.--acc]="e.sectionColor" href="#" (click)="$event.preventDefault(); nav.open(e)" [title]="e.label">
                <k-icon [name]="e.icon" [size]="15" /><span>{{ nav.chipLabel(e) }}</span></a></li>
            } @empty {
              <li class="empty">Ajoutez vos pages avec ☆ — elles apparaissent ici et dans la barre du haut.</li>
            }
          </ul>
        } @else {
          <k-nav-tree [only]="id" />
        }
      </div>
    }
  `,
  styles: [`
    :host { display: block; position: relative; }
    .rail { list-style: none; margin: 0; padding: 10px 0; display: flex; flex-direction: column; align-items: center; gap: 4px; }
    .sep { width: 28px; height: 1px; background: var(--nav-sep); margin: 4px 0; }
    .rail-tile { position: relative; width: 40px; height: 40px; border-radius: 11px; display: inline-flex; align-items: center; justify-content: center;
      color: var(--acc-ink); background: transparent; border: 0; padding: 0; cursor: pointer; transition: background var(--tr-fast); }
    .rail-tile:hover, .rail-tile.open { background: var(--acc-tint); }
    .rail-tile.current { background: var(--acc); color: var(--on-acc); }
    .rail-tile.open { box-shadow: inset 0 0 0 1px var(--acc); }
    .flyout { position: absolute; left: calc(var(--nav-rail-w) + 4px); width: 280px; max-height: calc(100vh - 80px); overflow-y: auto;
      background: var(--pop-bg); border: 1px solid var(--border-strong); border-radius: 14px; box-shadow: var(--shadow-lg);
      padding: 10px 8px 8px; z-index: 60; animation: fly-in .12s ease-out; }
    @keyframes fly-in { from { opacity: 0; transform: translateX(-4px); } }
    .fly-head { display: flex; gap: 10px; align-items: flex-start; padding: 2px 6px 10px; border-bottom: 1px solid var(--nav-sep); margin-bottom: 6px; }
    .fly-head .tile { width: 30px; height: 30px; border-radius: 9px; display: inline-flex; align-items: center; justify-content: center; flex: none;
      background: var(--acc-tint); color: var(--acc-ink); }
    .fly-head b { display: block; font-size: 14px; color: var(--nav-fg-strong); }
    .fly-head small { display: block; font-size: 11.5px; color: var(--pop-muted); line-height: 1.35; }
    .fav-list { list-style: none; margin: 0; padding: 0; }
    .fav-link { display: flex; align-items: center; gap: 10px; height: var(--nav-row-h); padding: 0 10px; border-radius: 8px; font-size: 13.5px;
      color: var(--nav-fg); text-decoration: none; }
    .fav-link k-icon { color: var(--acc-ink); }
    .fav-link:hover { background: var(--nav-hover-bg); color: var(--nav-fg-strong); }
    .fav-link span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .empty { font-size: 12px; color: var(--pop-muted); padding: 6px 10px; }
  `],
})
export class NavRailComponent {
  readonly nav = inject(NavigationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly openId = signal<string | null>(null);
  private readonly pinned = signal(false);
  readonly focusIndex = signal(0);
  private hoverTimer: ReturnType<typeof setTimeout> | null = null;
  private closeTimer: ReturnType<typeof setTimeout> | null = null;

  readonly tiles = computed(() => {
    const active = this.nav.active()?.sectionId ?? null;
    return [
      { id: FAVORITES, label: 'Mes favoris', icon: 'star', color: 'var(--primary)', current: false },
      ...this.nav.menuSections.map((s) => ({ id: s.id, label: s.label, icon: s.icon, color: s.color || 'var(--primary)', current: s.id === active })),
    ];
  });

  private readonly openSection = computed(() => this.nav.menuSections.find((s) => s.id === this.openId()) ?? null);
  readonly flyoutTitle = computed(() => (this.openId() === FAVORITES ? 'Mes favoris' : this.openSection()?.label ?? ''));
  readonly flyoutDesc = computed(() => (this.openId() === FAVORITES ? 'Vos pages, dans l’ordre de la barre du haut.' : this.openSection()?.description ?? ''));
  readonly flyoutIcon = computed(() => (this.openId() === FAVORITES ? 'star' : this.openSection()?.icon ?? 'help'));
  readonly flyoutColor = computed(() => (this.openId() === FAVORITES ? 'var(--primary)' : this.openSection()?.color || 'var(--primary)'));
  /** Volet aligné sur sa tuile (borné pour rester dans la fenêtre). */
  readonly flyoutTop = computed(() => {
    const i = this.tiles().findIndex((t) => t.id === this.openId());
    const top = 10 + i * 44 + (i > 0 ? 9 : 0) - 8;
    return Math.max(0, Math.min(top, window.innerHeight - 520));
  });

  constructor() {
    // La tuile active porte l'arrêt de tabulation ; toute navigation ferme le volet.
    effect(() => {
      this.nav.activeId();
      const tiles = this.tiles();
      untracked(() => {
        this.close(false);
        const i = tiles.findIndex((t) => t.current);
        this.focusIndex.set(i >= 0 ? i : 0);
      });
    });
  }

  /** Échap ferme le volet même ouvert au survol (le focus est alors ailleurs) et rend le focus à la tuile. */
  @HostListener('document:keydown', ['$event'])
  onDocumentKey(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.openId() || event.defaultPrevented) return;
    event.preventDefault();
    this.close();
  }

  hover(id: string): void {
    this.cancelClose();
    if (this.pinned()) return;
    if (this.hoverTimer) clearTimeout(this.hoverTimer);
    this.hoverTimer = setTimeout(() => this.openId.set(id), this.openId() ? 0 : 120);
  }

  leave(): void {
    if (this.hoverTimer) { clearTimeout(this.hoverTimer); this.hoverTimer = null; }
    if (this.pinned()) return;
    this.cancelClose();
    this.closeTimer = setTimeout(() => this.openId.set(null), 300);
  }

  cancelClose(): void {
    if (this.closeTimer) { clearTimeout(this.closeTimer); this.closeTimer = null; }
  }

  /** Clic : ouvre et épingle (un second clic sur la même tuile ferme). */
  pin(id: string): void {
    this.cancelClose();
    if (this.hoverTimer) { clearTimeout(this.hoverTimer); this.hoverTimer = null; }
    if (this.pinned() && this.openId() === id) { this.close(false); return; }
    this.openId.set(id);
    this.pinned.set(true);
    document.addEventListener('pointerdown', this.outside, { capture: true });
  }

  private readonly outside = (event: Event): void => {
    if (this.host.nativeElement.contains(event.target as Node)) return;
    this.close(false);
  };

  close(restoreFocus = true): void {
    const id = this.openId();
    this.openId.set(null);
    this.pinned.set(false);
    document.removeEventListener('pointerdown', this.outside, { capture: true });
    if (restoreFocus && id) this.tileEl(id)?.focus();
  }

  private tileEl(id: string): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>(`[data-testid="nav-rail-${CSS.escape(id)}"]`);
  }

  onKey(event: KeyboardEvent): void {
    const tiles = this.tiles();
    const next = menuStep(tiles.length, this.focusIndex(), event.key);
    if (next !== null) {
      event.preventDefault();
      this.focusIndex.set(next);
      this.tileEl(tiles[next]!.id)?.focus();
      return;
    }
    const id = tiles[this.focusIndex()]?.id;
    if (!id) return;
    if (event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.openId.set(id);
      this.pinned.set(true);
      document.addEventListener('pointerdown', this.outside, { capture: true });
      setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('.flyout li[role="treeitem"][tabindex="0"], .flyout a')?.focus());
    } else if (event.key === 'Escape' && this.openId()) {
      event.preventDefault();
      this.close();
    }
  }

  onFlyoutKey(event: KeyboardEvent): void {
    if (event.key === 'Escape' || (event.key === 'ArrowLeft' && this.openId() === FAVORITES)) {
      event.preventDefault();
      event.stopPropagation();
      this.close();
    }
  }
}
