/* =============================================================================
 * SHARED · paginator.component.ts — `<k-paginator>` : pages et taille de page.
 * -----------------------------------------------------------------------------
 * « 21–40 sur 312 », tailles de page en pastilles (10 / 20 / 30 / 50 par
 * défaut), précédent / suivant, numéros de page avec ellipses. Ne charge rien :
 * il émet la page ou la taille choisie, la page parente recharge.
 * ========================================================================== */
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { IconComponent } from './icon.component';

/** Numéros affichés : 1 … p-1 p p+1 … n (`0` = ellipse). Fonction pure. */
export function pageWindow(page: number, pages: number): number[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages));
  const sorted = [...set].sort((a, b) => a - b);
  const out: number[] = [];
  sorted.forEach((p, i) => { if (i > 0 && p - sorted[i - 1] > 1) out.push(0); out.push(p); });
  return out;
}

@Component({
  selector: 'k-paginator',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [IconComponent],
  template: `
    <nav class="pager" aria-label="Pagination">
      <span class="range">{{ total === 0 ? 'Aucun résultat' : from() + '–' + to() + ' sur ' + total }}</span>
      <div class="sizes" role="group" aria-label="Éléments par page">
        <span class="lbl">Par page</span>
        @for (s of sizes; track s) {
          <button type="button" [class.on]="s === pageSize" [attr.aria-pressed]="s === pageSize" (click)="pageSizeChange.emit(s)">{{ s }}</button>
        }
      </div>
      <div class="pages">
        <button type="button" class="nav" (click)="go(page - 1)" [disabled]="page <= 1" aria-label="Page précédente"><k-icon name="chevron-left" [size]="14" /></button>
        @for (p of window(); track $index) {
          @if (p === 0) { <span class="gap">…</span> }
          @else { <button type="button" [class.on]="p === page" [attr.aria-current]="p === page ? 'page' : null" (click)="go(p)">{{ p }}</button> }
        }
        <button type="button" class="nav" (click)="go(page + 1)" [disabled]="page >= pages" aria-label="Page suivante"><k-icon name="chevron-right" [size]="14" /></button>
      </div>
    </nav>
  `,
  styles: [`
    .pager { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px; justify-content: space-between; padding: 10px 2px; font-size: 12px; }
    .range { color: var(--text-secondary); }
    .sizes, .pages { display: flex; align-items: center; gap: 4px; }
    .lbl { color: var(--text-muted); margin-right: 4px; }
    button { min-width: 30px; height: 30px; padding: 0 8px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg-input);
      color: var(--text-secondary); cursor: pointer; font-size: 12px; display: inline-flex; align-items: center; justify-content: center; }
    button:hover:not(:disabled) { border-color: var(--primary); color: var(--text); }
    button.on { background: var(--primary); border-color: var(--primary); color: #111; font-weight: 700; }
    button:disabled { opacity: .35; cursor: default; }
    .gap { color: var(--text-muted); padding: 0 4px; }
  `],
})
export class PaginatorComponent {
  @Input() page = 1;
  @Input() pages = 1;
  @Input() pageSize = 20;
  @Input() total = 0;
  @Input() sizes: readonly number[] = [10, 20, 30, 50];
  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();

  from() { return (this.page - 1) * this.pageSize + 1; }
  to() { return Math.min(this.total, this.page * this.pageSize); }
  window() { return pageWindow(this.page, this.pages); }
  go(p: number) { if (p >= 1 && p <= this.pages && p !== this.page) this.pageChange.emit(p); }
}
