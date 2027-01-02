import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ActionService } from '../../../shared/services/action.service';
import { SeriesFormComponent } from '../components/series-form.component';
import type { SeriesDraft } from '../models/series-draft.model';
import { draftOf } from '../services/series-draft';
import { SeriesService } from '../services/series.service';

@Component({
  selector: 'bo-series-create',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [PageHeaderComponent, SeriesFormComponent],
  template: `
    <k-page-header title="Nouvelle série" icon="library" subtitle="Elle naît en brouillon : ajoutez les cartes, puis envoyez-la en validation." />
    <bo-series-form [draft]="draft" [busy]="busy()" action="Créer le brouillon" (saved)="create($event)" />
  `,
})
export class SeriesCreateComponent {
  private readonly service = inject(SeriesService);
  private readonly action = inject(ActionService);
  private readonly router = inject(Router);
  readonly draft = draftOf(null);
  readonly busy = signal(false);

  async create(draft: SeriesDraft): Promise<void> {
    this.busy.set(true);
    const made = await this.action.run(() => this.service.create(draft), 'Brouillon créé');
    this.busy.set(false);
    if (made) await this.router.navigate(['/series', made.value._id]);
  }
}
