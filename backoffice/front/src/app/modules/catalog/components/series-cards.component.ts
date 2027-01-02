import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, output, signal, type OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EMPTY_PAGE, type Page } from '../../../core/api/page.model';
import { EmptyComponent } from '../../../shared/components/empty.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { PaginatorComponent } from '../../../shared/components/paginator.component';
import { ActionService } from '../../../shared/services/action.service';
import { debounce } from '../../../shared/services/debounce';
import { imageUrl } from '../../../shared/services/image-url';
import type { Card } from '../models/card.model';
import type { Series } from '../models/series.model';
import { SeriesService } from '../services/series.service';
import { CardFormComponent } from './card-form.component';

@Component({
  selector: 'bo-series-cards',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [EmptyComponent, CurrencyPipe, FormsModule, IconComponent, PaginatorComponent, CardFormComponent],
  template: `
    <datalist id="rarities">@for (r of series().rarities; track r) { <option [value]="r"></option> }</datalist>
    <div class="filters">
      <div class="search-box"><k-icon name="search" [size]="16" /><input type="search" [(ngModel)]="q" (ngModelChange)="search()" placeholder="Nom, numéro, illustrateur" aria-label="Chercher une carte"></div>
      <select [(ngModel)]="rarity" (ngModelChange)="load(1)" aria-label="Rareté"><option value="">Toutes raretés</option>@for (r of series().rarities; track r) { <option [value]="r">{{ r }}</option> }</select>
      <select [(ngModel)]="missing" (ngModelChange)="load(1)" aria-label="Ce qui manque"><option value="">Complètes ou non</option><option value="image">Sans visuel</option><option value="price">Sans prix</option></select>
      <select [(ngModel)]="sort" (ngModelChange)="load(1)" aria-label="Tri"><option value="index">Ordre de la série</option><option value="name">Nom</option><option value="price">Prix décroissant</option><option value="updated">Modifiées récemment</option></select>
      @if (series().rights.edit) { <button class="btn btn-primary btn-sm" (click)="adding.set(!adding())">{{ adding() ? 'Fermer' : 'Ajouter une carte' }}</button> }
    </div>
    @if (adding()) { <div class="card"><bo-card-form [series]="series()" (changed)="refresh()" /></div> }
    <div class="card table-card">
      <table>
        <thead><tr><th></th><th>Numéro</th><th>Nom</th><th>Rareté</th><th class="num">Valeur</th><th class="num">Joueurs</th><th></th></tr></thead>
        <tbody>
          @for (c of page().data; track c._id) {
            <tr>
              <td class="thumb">@if (url(c.image); as src) { <img [src]="src" alt="" loading="lazy" width="34" height="48"> }</td>
              <td class="mono">{{ c.number }}</td><td class="strong">{{ c.name }}</td><td>{{ c.rarity ?? '—' }}</td>
              <td class="num">{{ c.priceEur === null ? 'sans prix' : (c.priceEur | currency: 'EUR') }}</td><td class="num">{{ c.collectors || '' }}</td>
              <td><div class="btn-row end"><button class="btn btn-ghost btn-sm" (click)="toggle(c)" [attr.aria-expanded]="opened() === c._id" [attr.aria-label]="'Ouvrir ' + c.name"><k-icon [name]="opened() === c._id ? 'chevron-up' : 'edit'" [size]="14" /></button></div></td>
            </tr>
            @if (opened() === c._id) { <tr class="open"><td colspan="7"><bo-card-form [series]="series()" [card]="c" (changed)="refresh()" /></td></tr> }
          } @empty { <tr><td colspan="7" class="empty-state"><bo-empty>Aucune carte ne correspond.</bo-empty></td></tr> }
        </tbody>
      </table>
    </div>
    <k-paginator [page]="page().meta.page" [pages]="page().meta.pages" [total]="page().meta.total" [pageSize]="limit" [sizes]="[25, 50, 100]" (pageChange)="load($event)" (pageSizeChange)="limit = $event; load(1)" />
  `,
  styles: [`
    .thumb { width: 50px; padding: 6px 0 6px 14px; }
    .thumb img { display: block; border-radius: 4px; object-fit: cover; }
    .open td { background: var(--bg-elevated); }
  `],
})
export class SeriesCardsComponent implements OnInit {
  private readonly service = inject(SeriesService);
  private readonly action = inject(ActionService);
  readonly series = input.required<Series>();
  readonly changed = output<void>();
  readonly page = signal<Page<Card>>(EMPTY_PAGE);
  readonly opened = signal<string | null>(null);
  readonly adding = signal(false);
  readonly url = imageUrl;
  readonly search = debounce(() => void this.load(1));
  q = '';
  rarity = '';
  missing = '';
  sort = 'index';
  limit = 25;
  private asked = 0;

  ngOnInit(): void { void this.load(1); }
  toggle(card: Card): void { this.opened.set(this.opened() === card._id ? null : card._id); }

  async load(page: number): Promise<void> {
    const ask = ++this.asked;
    const found = await this.action.run(() => this.service.cards(this.series()._id, { q: this.q, rarity: this.rarity, missing: this.missing, sort: this.sort, page, limit: this.limit }));
    if (found && ask === this.asked) this.page.set(found.value);
  }

  refresh(): void {
    this.opened.set(null);
    void this.load(this.page().meta.page);
    this.changed.emit();
  }
}
