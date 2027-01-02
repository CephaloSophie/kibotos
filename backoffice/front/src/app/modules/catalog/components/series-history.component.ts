import { ChangeDetectionStrategy, Component, inject, input, signal, type OnInit } from '@angular/core';
import { EMPTY_PAGE, type Page } from '../../../core/api/page.model';
import { AuditListComponent } from '../../../shared/components/audit-list.component';
import { PaginatorComponent } from '../../../shared/components/paginator.component';
import type { AuditLine } from '../../../shared/models/audit-line.model';
import { ActionService } from '../../../shared/services/action.service';
import { SeriesService } from '../services/series.service';

@Component({
  selector: 'bo-series-history',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [AuditListComponent, PaginatorComponent],
  template: `
    <div class="card table-card"><bo-audit-list [lines]="page().data" /></div>
    <k-paginator [page]="page().meta.page" [pages]="page().meta.pages" [total]="page().meta.total" [pageSize]="30" [sizes]="[30]" (pageChange)="load($event)" />
  `,
})
export class SeriesHistoryComponent implements OnInit {
  private readonly service = inject(SeriesService);
  private readonly action = inject(ActionService);
  readonly seriesId = input.required<string>();
  readonly page = signal<Page<AuditLine>>(EMPTY_PAGE);

  ngOnInit(): void { void this.load(1); }

  async load(page: number): Promise<void> {
    const found = await this.action.run(() => this.service.history(this.seriesId(), page));
    if (found) this.page.set(found.value);
  }
}
