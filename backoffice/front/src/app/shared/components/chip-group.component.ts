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
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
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
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [IconComponent],
  templateUrl: './chip-group.component.html',
  styleUrl: './chip-group.component.scss',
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
