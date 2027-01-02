import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { EMPTY_PAGE, type Page } from '../../../core/api/page.model';
import { ChipGroupComponent } from '../../../shared/components/chip-group.component';
import { EmptyComponent } from '../../../shared/components/empty.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { PaginatorComponent } from '../../../shared/components/paginator.component';
import { SignatureLineComponent } from '../../../shared/components/signature-line.component';
import { ActionService } from '../../../shared/services/action.service';
import { debounce } from '../../../shared/services/debounce';
import { StatusBadgeComponent } from '../components/status-badge.component';
import type { Category } from '../models/category.model';
import type { SeriesRow } from '../models/series.model';
import { CategoryService } from '../services/category.service';
import { SeriesService } from '../services/series.service';

@Component({
  selector: 'bo-series-list',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [EmptyComponent, CurrencyPipe, DecimalPipe, FormsModule, RouterLink, ChipGroupComponent, IconComponent, PageHeaderComponent, PaginatorComponent, SignatureLineComponent, StatusBadgeComponent],
  template: `
    <k-page-header title="Séries et cartes" icon="library" subtitle="Une série naît en brouillon, passe en validation, puis devient visible des joueurs.">
      <a class="btn btn-secondary" routerLink="/series/import"><k-icon name="upload" [size]="14" /> Importer</a>
      <a class="btn btn-primary" routerLink="/series/new"><k-icon name="plus" [size]="14" /> Nouvelle série</a>
    </k-page-header>
    <div class="filters">
      <div class="search-box"><k-icon name="search" [size]="16" /><input type="search" [(ngModel)]="q" (ngModelChange)="search()" placeholder="Nom, numéro, code" aria-label="Chercher une série"></div>
      <select [(ngModel)]="category" (ngModelChange)="load(1)" aria-label="Catégorie"><option value="">Toutes les catégories</option>@for (c of categories(); track c._id) { <option [value]="c._id">{{ c.name }}</option> }</select>
      <k-chip-group [items]="chips()" [value]="status()" (valueChange)="filter($event)" ariaLabel="État" />
      <label class="form-check"><input type="checkbox" [(ngModel)]="mine" (ngModelChange)="load(1)"><span>Les miennes</span></label>
    </div>
    <div class="card table-card">
      <table>
        <thead><tr><th>Série</th><th>Catégorie</th><th>État</th><th class="num">Cartes</th><th class="num">Valeur</th></tr></thead>
        <tbody>
          @for (s of page().data; track s._id) {
            <tr>
              <td><a class="strong" [routerLink]="['/series', s._id]">{{ s.name }}</a>&ngsp;<span class="muted">{{ s.setNumber }} · {{ s.language }}</span>
                <bo-signature [by]="s.updatedBy" [at]="s.updatedAt" verb="Modifiée par" /></td>
              <td>{{ s.category?.name ?? '—' }}</td>
              <td><bo-status-badge [status]="s.status" />@if (s.status === 'pending' && s.review) { <span class="cell-sub">chez {{ s.review.assignedTo.displayName }}</span> }</td>
              <td class="num">{{ s.totalCards | number }}</td><td class="num">{{ s.catalogValueEur | currency: 'EUR' }}</td>
            </tr>
          } @empty { <tr><td colspan="5" class="empty-state"><bo-empty>Aucune série ne correspond.</bo-empty></td></tr> }
        </tbody>
      </table>
    </div>
    <k-paginator [page]="page().meta.page" [pages]="page().meta.pages" [total]="page().meta.total" [pageSize]="limit" [sizes]="[25, 50, 100]" (pageChange)="load($event)" (pageSizeChange)="limit = $event; load(1)" />
  `,
})
export class SeriesListComponent {
  private readonly service = inject(SeriesService);
  private readonly action = inject(ActionService);
  private readonly router = inject(Router);
  /** Dans l'adresse : les vues du menu y mènent. */
  readonly status = input('', { transform: (v: string | undefined) => v ?? '' });
  readonly page = signal<Page<SeriesRow>>(EMPTY_PAGE);
  readonly categories = signal<Category[]>([]);
  private readonly counts = signal<Record<string, number>>({});
  readonly chips = computed(() => [
    { value: '', label: 'Toutes' },
    ...[['draft', 'Brouillons'], ['pending', 'En validation'], ['published', 'Publiées'], ['rejected', 'Refusées']]
      .map(([value, label]) => ({ value: value!, label: `${label} (${this.counts()[value!] ?? 0})` })),
  ]);
  readonly search = debounce(() => void this.load(1));
  q = '';
  category = '';
  mine = false;
  limit = 25;
  private asked = 0;

  constructor() {
    const categories = inject(CategoryService);
    void this.action.run(() => categories.list()).then((r) => { if (r) this.categories.set(r.value); });
    effect(() => { this.status(); void this.load(1); });
  }

  filter(status: string): void { void this.router.navigate([], { queryParams: status ? { status } : {} }); }

  async load(page: number): Promise<void> {
    const ask = ++this.asked;
    const found = await this.action.run(() => this.service.page({
      q: this.q, category: this.category, status: this.status(), mine: this.mine ? 1 : '', page, limit: this.limit,
    }));
    if (!found || ask !== this.asked) return;
    this.page.set(found.value);
    this.counts.set(found.value.counts);
  }
}
