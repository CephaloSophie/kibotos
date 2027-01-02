/* =============================================================================
 * SHARED · bar-chart.component.ts — Histogramme léger, en SVG pur.
 * -----------------------------------------------------------------------------
 * Une série quotidienne en barres, avec info-bulle native (`<title>`) : ni
 * bibliothèque de graphes, ni requête CDN. Les couleurs viennent du thème
 * (`--primary`, `--info`) : l'histogramme suit les cinq thèmes du back-office.
 * ========================================================================== */
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'k-bar-chart',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  template: `
    <svg [attr.viewBox]="'0 0 ' + width + ' ' + height" preserveAspectRatio="none" class="chart" [class.compact]="compact" [class.info]="tone === 'info'">
      @for (v of series; track $index) {
        <rect [attr.x]="$index * step + 1" [attr.y]="height - barH(v)" [attr.width]="step - 2" [attr.height]="barH(v)" rx="1.5">
          <title>{{ labels[$index] }} · {{ v }} {{ unit }}</title>
        </rect>
      }
    </svg>
    <div class="axis"><span>{{ labels[0] }}</span><span>{{ total }} {{ unit }} · max {{ max }}/jour</span><span>{{ labels[labels.length - 1] }}</span></div>
  `,
  styles: [`
    :host { display: block; }
    .chart { width: 100%; height: 110px; display: block; }
    .chart.compact { height: 50px; margin-top: 10px; }
    rect { fill: var(--primary); opacity: .85; }
    rect:hover { opacity: 1; }
    .info rect { fill: var(--info); }
    .axis { display: flex; justify-content: space-between; font-size: 10.5px; color: var(--text-muted); margin-top: 3px; }
  `],
})
export class BarChartComponent {
  @Input() series: number[] = [];
  @Input() labels: string[] = [];
  @Input() unit = '';
  @Input() tone: 'primary' | 'info' = 'primary';
  @Input() compact = false;
  readonly width = 300;
  get height() { return this.compact ? 50 : 110; }
  get step() { return this.width / Math.max(1, this.series.length); }
  get max() { return Math.max(0, ...this.series); }
  get total() { return this.series.reduce((s, v) => s + v, 0); }
  /** Une valeur non nulle reste visible (2 px) même face à un gros maximum. */
  barH(v: number) { return v <= 0 ? 0 : Math.max(2, (v / Math.max(1, this.max)) * (this.height - 4)); }
}
