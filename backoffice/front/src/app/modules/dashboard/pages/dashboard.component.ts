import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuditListComponent } from '../../../shared/components/audit-list.component';
import { BarChartComponent } from '../../../shared/components/bar-chart.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatTileComponent } from '../../../shared/components/stat-tile.component';
import { ActionService } from '../../../shared/services/action.service';
import type { Dashboard, EconomyDay } from '../models/dashboard.model';
import { DashboardService } from '../services/dashboard.service';

type Counter = Exclude<keyof EconomyDay, 'day'>;

const CHARTS: { key: Counter; title: string; unit: string }[] = [
  { key: 'connections', title: 'Joueurs récompensés par jour', unit: 'joueur(s)' },
  { key: 'scans', title: 'Cartes scannées', unit: 'carte(s)' },
  { key: 'purchases', title: 'Achats et conversions', unit: 'achat(s)' },
  { key: 'diamondsGranted', title: 'Diamants donnés', unit: 'diamant(s)' },
  { key: 'diamondsSpent', title: 'Diamants dépensés', unit: 'diamant(s)' },
  { key: 'binders', title: 'Classeurs obtenus', unit: 'classeur(s)' },
];

@Component({
  selector: 'bo-dashboard',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink, AuditListComponent, BarChartComponent, PageHeaderComponent, StatTileComponent],
  template: `
    <k-page-header title="Tableau de bord" icon="dashboard" subtitle="Le catalogue, les joueurs et l'économie des trente derniers jours." />
    @if (data(); as d) {
      <div class="stack">
        <div class="kpis">
          <k-stat-tile label="Joueurs" [value]="format(d.overview.accounts)" icon="users" />
          @if (d.summary; as s) { <k-stat-tile label="VIP aujourd'hui" [value]="format(s.vip)" icon="crown" /> }
          <k-stat-tile label="Séries publiées" [value]="format(d.overview.series['published'] ?? 0)" icon="library" [hint]="(d.overview.series['draft'] ?? 0) + ' brouillon(s)'" />
          <k-stat-tile label="Cartes" [value]="format(d.overview.cards)" icon="cards" />
          <k-stat-tile label="À valider par vous" [value]="d.overview.pendingForMe.length" icon="check-circle" [tone]="d.overview.pendingForMe.length ? 'warn' : 'default'" />
        </div>
        @if (d.overview.pendingForMe.length) {
          <div class="info-box">En attente de votre avis : @for (r of d.overview.pendingForMe; track r._id; let last = $last) { <a routerLink="/reviews">{{ r.label }}</a>{{ last ? '' : ', ' }} }</div>
        }
        @if (charts().length) {
          <div class="charts">
            @for (c of charts(); track c.key) {
              <section class="card"><h2 class="section-title">{{ c.title }}</h2><p class="section-sub">{{ format(c.total) }} en trente jours</p>
                <k-bar-chart [series]="c.values" [labels]="labels()" [unit]="c.unit" /></section>
            }
          </div>
        }
        <section class="card table-card"><h2 class="section-title pad">Dernières actions sur le catalogue et les joueurs</h2><bo-audit-list [lines]="d.overview.recent" /></section>
      </div>
    }
  `,
  styles: [`
    .charts { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: var(--sp-4); }
    .charts .card { margin: 0; }
    .pad { padding: 16px 16px 4px; }
  `],
})
export class DashboardComponent {
  readonly data = signal<Dashboard | null>(null);
  readonly labels = computed(() => (this.data()?.days ?? []).map((d) => `${d.day.slice(8)}/${d.day.slice(5, 7)}`));
  readonly charts = computed(() => {
    const days = this.data()?.days;
    if (!days) return [];
    return CHARTS.map((c) => {
      const values = days.map((d) => d[c.key] ?? 0);
      return { ...c, values, total: values.reduce((a, b) => a + b, 0) };
    });
  });

  constructor() {
    const service = inject(DashboardService);
    void inject(ActionService).run(() => service.read()).then((r) => { if (r) this.data.set(r.value); });
  }

  format(n: number): string { return new Intl.NumberFormat('fr-FR').format(n); }
}
