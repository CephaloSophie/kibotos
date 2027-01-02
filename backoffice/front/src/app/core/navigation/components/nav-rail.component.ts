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
import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, effect, inject, signal, untracked } from '@angular/core';
import { IconComponent } from '../../../shared/components/icon.component';
import { NavigationService } from '../services/navigation.service';
import { NavTreeComponent } from './nav-tree.component';
import { menuStep } from '../domain/nav-keys';

const FAVORITES = 'favorites';

@Component({
  selector: 'k-nav-rail',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [IconComponent, NavTreeComponent],
  templateUrl: './nav-rail.component.html',
  styleUrl: './nav-rail.component.scss',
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
