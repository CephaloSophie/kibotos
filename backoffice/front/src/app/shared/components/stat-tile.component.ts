/* =============================================================================
 * SHARED · stat-tile.component.ts — Carte d'indicateur (KPI).
 * -----------------------------------------------------------------------------
 * Un chiffre clé + libellé + indice, habillé au thème. Réutilisable dans tous
 * les onglets d'analyse. Aucune dépendance.
 * ========================================================================== */
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { IconComponent } from './icon.component';

@Component({
  selector: 'k-stat-tile',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="tile" [class.warn]="tone === 'warn'" [class.danger]="tone === 'danger'">
      @if (icon) { <span class="ico"><k-icon [name]="icon" [size]="18" /></span> }
      <div class="body">
        <div class="value">{{ value }}</div>
        <div class="label">{{ label }}</div>
        @if (hint) { <div class="hint">{{ hint }}</div> }
      </div>
    </div>
  `,
  styles: [`
    .tile {
      display: flex; align-items: center; gap: 12px;
      background: var(--bg-panel); border: 1px solid var(--border);
      border-radius: var(--radius); padding: 14px 16px; min-width: 0;
    }
    .tile.warn { border-color: color-mix(in srgb, var(--warning, #e0a106) 45%, var(--border)); }
    .tile.danger { border-color: color-mix(in srgb, var(--danger, #e5484d) 45%, var(--border)); }
    .ico { display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; flex-shrink: 0;
      border-radius: var(--radius-sm); background: var(--primary-glow); color: var(--primary); }
    .tile.warn .ico { background: color-mix(in srgb, var(--warning, #e0a106) 16%, transparent); color: var(--warning, #e0a106); }
    .tile.danger .ico { background: color-mix(in srgb, var(--danger, #e5484d) 16%, transparent); color: var(--danger, #e5484d); }
    .body { min-width: 0; }
    .value { font-size: 22px; font-weight: 800; color: var(--text-primary); line-height: 1.1; }
    .label { font-size: 12px; color: var(--text-secondary); margin-top: 2px; }
    .hint { font-size: 10.5px; color: var(--text-muted); margin-top: 1px; }
  `],
})
export class StatTileComponent {
  @Input() value: string | number = '';
  @Input() label = '';
  @Input() hint = '';
  @Input() icon?: string;
  @Input() tone: 'default' | 'warn' | 'danger' = 'default';
}
