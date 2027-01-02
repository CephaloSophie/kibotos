/* =============================================================================
 * NAVIGATION · favorites-manager.component.ts — « Gérer mes favoris ».
 * -----------------------------------------------------------------------------
 * Boîte modale (patron des popups du BO, jamais `confirm()` natif) :
 * liste ORDONNÉE (position G 1…9), poignée de glisser, ↑ ↓ ✕ ; au clavier
 * ↑ ↓ choisir, Alt ↑ ↓ déplacer, Suppr retirer ; « Ajouter une page… » (même
 * recherche que l'en-tête) ; « Rétablir les suggestions » ; « Terminé ».
 * ========================================================================== */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, HostListener, type OnDestroy, type OnInit, inject, signal } from '@angular/core';
import { IconComponent } from '../../../shared/components/icon.component';
import { DialogService } from '../../../shared/services/dialog.service';
import { NavigationService } from '../services/navigation.service';
import { NavSearchComponent } from './nav-search.component';
import { DragReorder } from '../services/drag-reorder';
import type { NavEntry } from '../domain/nav-types';

@Component({
  selector: 'k-favorites-manager',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [IconComponent, NavSearchComponent],
  templateUrl: './favorites-manager.component.html',
  styleUrl: './favorites-manager.component.scss',
})
export class FavoritesManagerComponent implements OnInit, OnDestroy {
  readonly nav = inject(NavigationService);
  private readonly dialog = inject(DialogService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly sel = signal(0);
  readonly slot = signal<number | null>(null);
  private returnTo: HTMLElement | null = null;

  readonly drag = new DragReorder({
    axis: 'y',
    items: () => [...this.host.nativeElement.querySelectorAll<HTMLElement>('.frow')],
    onSlot: (slot) => this.slot.set(slot),
    onDrop: (from, to) => {
      const id = this.nav.favorites()[from];
      if (id) { this.nav.moveFavorite(id, to); this.sel.set(to); }
    },
  });

  ngOnInit(): void {
    this.returnTo = document.activeElement as HTMLElement | null;
    setTimeout(() => this.focusRow(0) || this.host.nativeElement.querySelector<HTMLElement>('input')?.focus());
  }

  ngOnDestroy(): void {
    const target = this.returnTo;
    setTimeout(() => { if (target?.isConnected) target.focus(); });
  }

  close(): void { this.nav.closeSurface('manager'); }

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: Event): void {
    if (event.defaultPrevented) return;
    event.preventDefault();
    this.close();
  }

  private focusRow(i: number): boolean {
    const rows = this.host.nativeElement.querySelectorAll<HTMLElement>('.frow');
    const row = rows[Math.max(0, Math.min(rows.length - 1, i))];
    if (!row) return false;
    this.sel.set(Math.max(0, Math.min(rows.length - 1, i)));
    row.focus();
    return true;
  }

  onRowKey(event: KeyboardEvent, e: NavEntry, i: number): void {
    if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      const to = i + (event.key === 'ArrowUp' ? -1 : 1);
      this.move(e, to);
      this.cdr.detectChanges();
      this.focusRow(to);
      return;
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); this.focusRow(i + (event.key === 'ArrowUp' ? -1 : 1)); return; }
    if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); this.remove(e, i); }
  }

  move(e: NavEntry, to: number): void {
    if (to < 0 || to >= this.nav.favorites().length) return;
    this.nav.moveFavorite(e.id, to);
    this.sel.set(to);
  }

  remove(e: NavEntry, i: number): void {
    this.nav.removeFavorite(e.id);
    setTimeout(() => this.focusRow(Math.min(i, this.nav.favorites().length - 1)));
  }

  add(entry: NavEntry): void {
    if (!this.nav.isFavorite(entry.id)) this.nav.toggleFavorite(entry.id);
  }

  async reset(): Promise<void> {
    const ok = await this.dialog.confirm({
      title: 'Rétablir les suggestions ?',
      message: 'Vos favoris actuels seront remplacés par les pages proposées par défaut.',
      details: this.nav.quickActions.map((q) => q.label),
      confirmLabel: 'Rétablir',
    });
    if (ok) this.nav.resetFavorites();
  }

  /** Focus piégé dans la boîte. */
  trap(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    const items = [...this.host.nativeElement.querySelectorAll<HTMLElement>('.frow[tabindex="0"], input, .nav-dialog-f button')];
    if (!items.length) return;
    const first = items[0]!, last = items[items.length - 1]!;
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
}
