/* =============================================================================
 * NAVIGATION · favorites-manager.component.ts — « Gérer mes favoris ».
 * -----------------------------------------------------------------------------
 * Boîte modale (patron des popups du BO, jamais `confirm()` natif) :
 * liste ORDONNÉE (position G 1…9), poignée de glisser, ↑ ↓ ✕ ; au clavier
 * ↑ ↓ choisir, Alt ↑ ↓ déplacer, Suppr retirer ; « Ajouter une page… » (même
 * recherche que l'en-tête) ; « Rétablir les suggestions » ; « Terminé ».
 * ========================================================================== */
import { ChangeDetectorRef, Component, ElementRef, HostListener, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { IconComponent } from '../../shared/components/icon.component';
import { DialogService } from '../../shared/services/dialog.service';
import { NavigationService } from './navigation.service';
import { NavSearchComponent } from './nav-search.component';
import { DragReorder } from './drag-reorder';
import type { NavEntry } from './nav-model';

@Component({
  selector: 'k-favorites-manager',
  imports: [IconComponent, NavSearchComponent],
  template: `
    <div class="nav-scrim" (click)="close()" aria-hidden="true"></div>
    <div class="nav-dialog" role="dialog" aria-modal="true" aria-labelledby="nav-fav-title" data-testid="fav-manager" (keydown)="trap($event)">
      <div class="nav-dialog-h">
        <k-icon name="star" [size]="18" />
        <div><h2 id="nav-fav-title">Gérer mes favoris</h2>
          <p>L'ordre ici est celui de la barre du haut et des raccourcis <kbd class="nav-kbd">G</kbd> <kbd class="nav-kbd">1</kbd>…<kbd class="nav-kbd">9</kbd>. Gardés dans ce navigateur.</p></div>
      </div>
      <div class="nav-dialog-b">
        <div class="list" role="listbox" aria-label="Favoris, dans l'ordre" aria-description="Alt + flèches : déplacer, Suppr : retirer">
          @for (e of nav.favoriteEntries(); track e.id; let i = $index; let last = $last) {
            <div class="frow acc" role="option" [style.--acc]="e.sectionColor" [attr.aria-selected]="i === sel()" [class.sel]="i === sel()"
                 [attr.tabindex]="i === sel() ? 0 : -1" (focus)="sel.set(i)" (keydown)="onRowKey($event, e, i)"
                 [class.drop-before]="slot() === i" [class.drop-after]="last && slot() === i + 1" [attr.data-testid]="'fav-row-' + e.id">
              <span class="grip" (pointerdown)="drag.down($event, i)" aria-hidden="true" title="Glisser pour déplacer"><k-icon name="grip-vertical" [size]="15" /></span>
              <span class="pos">{{ i < 9 ? 'G ' + (i + 1) : '' }}</span>
              <span class="nav-tile big"><k-icon [name]="e.icon" [size]="14" /></span>
              <span class="m"><b>{{ e.kind === 'page' ? e.label : e.shortLabel }}</b><small>{{ e.sectionLabel }}@if (e.parentLabel) { › {{ e.parentLabel }} }</small></span>
              <button type="button" class="nav-icon-btn" tabindex="-1" (click)="move(e, i - 1)" [disabled]="i === 0" title="Monter (Alt ↑)" aria-label="Monter"><k-icon name="arrow-up" [size]="14" /></button>
              <button type="button" class="nav-icon-btn" tabindex="-1" (click)="move(e, i + 1)" [disabled]="last" title="Descendre (Alt ↓)" aria-label="Descendre"><k-icon name="arrow-down" [size]="14" /></button>
              <button type="button" class="nav-icon-btn" tabindex="-1" (click)="remove(e, i)" title="Retirer (Suppr)" aria-label="Retirer"><k-icon name="x" [size]="14" /></button>
            </div>
          } @empty {
            <p class="empty">Aucun favori pour l'instant. Ajoutez une page ci-dessous, ou avec ☆ partout où elle apparaît.</p>
          }
        </div>
      </div>
      <!-- Hors de la zone qui défile : le champ reste visible même avec 24 favoris. -->
      <div class="add">
        <k-nav-search mode="inline" [pickOnly]="true" (picked)="add($event)" />
      </div>
      <div class="nav-dialog-f">
        <button type="button" class="nav-btn ghost" (click)="reset()" data-testid="fav-reset">Rétablir les suggestions</button>
        <button type="button" class="nav-btn primary" (click)="close()" data-testid="fav-done">Terminé</button>
      </div>
    </div>
  `,
  styles: [`
    .list { display: flex; flex-direction: column; gap: 2px; }
    .frow { display: flex; align-items: center; gap: 10px; min-height: 42px; padding: 0 8px; border-radius: 10px; outline: none; }
    .frow:hover, .frow.sel { background: var(--nav-hover-bg); }
    .frow:focus-visible { box-shadow: inset 0 0 0 2px var(--nav-focus); }
    .frow.drop-before { box-shadow: 0 -2px 0 var(--primary); }
    .frow.drop-after { box-shadow: 0 2px 0 var(--primary); }
    .grip { display: inline-flex; color: var(--pop-muted); cursor: grab; touch-action: none; }
    .pos { font: 600 11px var(--font-mono); color: var(--pop-muted); width: 30px; flex: none; }
    .nav-tile.big { width: 28px; height: 28px; border-radius: 8px; }
    .m { flex: 1; min-width: 0; }
    .m b { display: block; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .m small { display: block; font-size: 11px; color: var(--pop-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .nav-icon-btn { width: 28px; height: 28px; color: var(--pop-muted); }
    .nav-icon-btn:disabled { opacity: .35; cursor: default; }
    .empty { font-size: 13px; color: var(--pop-muted); padding: 10px 8px; margin: 0; }
    .add { padding: 8px 16px 10px; border-top: 1px solid var(--border); flex: none; }
    .add ::ng-deep .results { max-height: 220px; overflow-y: auto; }
    .add ::ng-deep .mode-inline .field { height: 38px; font-size: 13px; border-style: dashed; }
  `],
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
