/* =============================================================================
 * SHARED · chip-group.component.ts
 * -----------------------------------------------------------------------------
 * Filtre segmenté en pilules. Extrait après 3 usages dupliqués localement dans
 * tournaments / users / games / match-formats / table-themes / monitor / games
 * / dashboard (règle mémoire design_rules : 3 usages = promotion).
 *
 * Usage :
 *   <k-chip-group
 *     [items]="[
 *       { value: 'all',     label: 'Tous',      icon: 'library', color: 'var(--primary)' },
 *       { value: 'live',    label: 'En cours',  icon: 'activity', color: 'var(--warning)' },
 *     ]"
 *     [(value)]="statusFilter"
 *     (valueChange)="onFilterChange($event)" />
 *
 * Contrat API MINIMAL :
 *   • Items 100 % déclaratifs (aucun HTML dans le parent).
 *   • Value binding two-way standard Angular.
 *   • Color per-item override sur --seg-color (design system tokens).
 *   • `variant` : 'default' | 'success' | 'warning' | 'danger' — permet de
 *     colorer le fond actif selon la sémantique.
 * ========================================================================== */
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IconComponent } from './icon.component';

export interface ChipItem {
  value: string;
  label: string;
  icon?: string;
  color?: string;                  // token CSS ou hex (var(--warning) etc.)
  count?: number;                  // badge numéraire optionnel
  variant?: 'default' | 'success' | 'warning' | 'danger';
}

@Component({
  selector: 'k-chip-group',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="chip-group" role="tablist" [attr.aria-label]="ariaLabel">
      @for (item of items; track item.value) {
        <button role="tab"
                type="button"
                [class.active]="value === item.value"
                [class.success]="item.variant === 'success'"
                [class.warning]="item.variant === 'warning'"
                [class.danger]="item.variant === 'danger'"
                [style.--seg-color]="item.color || 'var(--primary)'"
                [attr.aria-selected]="value === item.value"
                (click)="select(item.value)">
          @if (item.icon) { <k-icon [name]="item.icon" [size]="12" /> }
          {{ item.label }}
          @if (item.count !== undefined) { <span class="seg-count">{{ item.count }}</span> }
        </button>
      }
    </div>
  `,
  styles: [`
    .chip-group {
      display: inline-flex; flex-wrap: wrap; gap: 2px;
      padding: 3px;
      background: var(--bg-panel);
      border: 1px solid var(--border);
      border-radius: var(--radius-pill);
    }
    button {
      --seg-color: var(--primary);
      display: inline-flex; align-items: center; gap: 4px;
      padding: 5px 12px;
      background: transparent;
      color: var(--text-secondary);
      border: none;
      font-family: inherit;
      font-size: var(--fs-xs); font-weight: 500;
      border-radius: var(--radius-pill);
      cursor: pointer;
      transition: all var(--tr-fast);
    }
    button:hover { color: var(--text-primary); background: rgba(255,255,255,.04); }
    button.active {
      background: color-mix(in srgb, var(--seg-color) 20%, transparent);
      color: var(--seg-color);
      box-shadow: 0 0 0 1px color-mix(in srgb, var(--seg-color) 40%, transparent) inset;
    }
    button.success.active { color: var(--success); background: var(--success-bg); }
    button.warning.active { color: var(--warning); background: var(--warning-bg); }
    button.danger.active { color: var(--danger); background: var(--danger-bg); }

    .seg-count {
      display: inline-block;
      min-width: 20px; padding: 0 6px;
      background: rgba(255,255,255,.08);
      border-radius: var(--radius-pill);
      font-size: 10px; font-weight: 700;
    }
    button.active .seg-count { background: color-mix(in srgb, var(--seg-color) 30%, transparent); }
  `],
})
export class ChipGroupComponent {
  @Input() items: ChipItem[] = [];
  @Input() value: string = '';
  @Input() ariaLabel: string = '';
  @Output() valueChange = new EventEmitter<string>();

  select(v: string) {
    if (this.value === v) return;
    this.value = v;
    this.valueChange.emit(v);
  }
}
