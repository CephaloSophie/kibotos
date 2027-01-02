import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EMPTY_PAGE, type Page } from '../../../core/api/page.model';
import { AuditListComponent } from '../../../shared/components/audit-list.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { PaginatorComponent } from '../../../shared/components/paginator.component';
import type { AuditLine } from '../../../shared/models/audit-line.model';
import { ActionService } from '../../../shared/services/action.service';
import { AuditService } from '../services/audit.service';

type Source = 'kibotos' | 'backoffice';

const TYPES: Record<Source, { value: string; label: string }[]> = {
  kibotos: [
    { value: 'series', label: 'Séries' }, { value: 'card', label: 'Cartes' }, { value: 'category', label: 'Catégories' }, { value: 'user', label: 'Joueurs' },
  ],
  backoffice: [
    { value: 'staff', label: 'Équipe et connexions' }, { value: 'settings', label: 'Réglages' }, { value: 'offer', label: 'Offres' },
    { value: 'binderModel', label: 'Modèles de classeurs' }, { value: 'storeAccount', label: 'Comptes de stores' }, { value: 'publication', label: 'Envois' },
  ],
};

@Component({
  selector: 'bo-audit',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, AuditListComponent, PageHeaderComponent, PaginatorComponent],
  template: `
    <k-page-header title="Journal" icon="history" subtitle="Qui a fait quoi, et quand." />
    <div class="tabs" role="tablist">
      <button role="tab" [attr.aria-selected]="source() === 'kibotos'" (click)="open('kibotos')">Catalogue et joueurs</button>
      <button role="tab" [attr.aria-selected]="source() === 'backoffice'" (click)="open('backoffice')">Équipe, réglages et boutique</button>
    </div>
    <div class="filters">
      <select [(ngModel)]="type" (ngModelChange)="load(1)" aria-label="Sujet"><option value="">Tous les sujets</option>
        @for (t of types[source()]; track t.value) { <option [value]="t.value">{{ t.label }}</option> }</select>
      <input type="date" [(ngModel)]="from" (ngModelChange)="load(1)" aria-label="Depuis le">
    </div>
    <div class="card table-card"><bo-audit-list [lines]="page().data" /></div>
    <k-paginator [page]="page().meta.page" [pages]="page().meta.pages" [total]="page().meta.total" [pageSize]="limit" [sizes]="[25, 50, 100]"
                 (pageChange)="load($event)" (pageSizeChange)="limit = $event; load(1)" />
  `,
})
export class AuditComponent {
  private readonly service = inject(AuditService);
  private readonly action = inject(ActionService);
  readonly types = TYPES;
  readonly source = signal<Source>('kibotos');
  readonly page = signal<Page<AuditLine>>(EMPTY_PAGE);
  type = '';
  from = '';
  limit = 25;

  constructor() { void this.load(1); }

  open(source: Source): void {
    this.source.set(source);
    this.type = '';
    void this.load(1);
  }

  async load(page: number): Promise<void> {
    const found = await this.action.run(() => this.service.page(this.source(), { page, limit: this.limit, type: this.type, from: this.from }));
    if (found) this.page.set(found.value);
  }
}
