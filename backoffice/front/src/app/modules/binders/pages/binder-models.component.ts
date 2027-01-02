import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EmptyComponent } from '../../../shared/components/empty.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ActionService } from '../../../shared/services/action.service';
import { PublicationService } from '../../publication/services/publication.service';
import { BinderModelStatus } from '../enums/binder-model-status.enum';
import type { BinderModel, BinderModelDraft } from '../models/binder-model.model';
import { BinderModelService } from '../services/binder-model.service';

const NEW: BinderModelDraft = { name: '', description: '', capacity: 200, priceDiamonds: 100, order: 0, status: BinderModelStatus.Active };

@Component({
  selector: 'bo-binder-models',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [EmptyComponent, DecimalPipe, FormsModule, IconComponent, PageHeaderComponent],
  templateUrl: './binder-models.component.html',
})
export class BinderModelsComponent {
  private readonly service = inject(BinderModelService);
  private readonly publications = inject(PublicationService);
  private readonly action = inject(ActionService);
  readonly models = signal<BinderModel[]>([]);
  readonly busy = signal(false);
  editing: BinderModel | null = null;
  draft: BinderModelDraft | null = null;

  constructor() { void this.load(); }

  edit(model: BinderModel | null): void {
    this.editing = model;
    const { name, description, capacity, priceDiamonds, order, status } = model ?? { ...NEW, order: this.models().length + 1 };
    this.draft = { name, description, capacity, priceDiamonds, order, status };
  }

  setActive(draft: BinderModelDraft, active: boolean): void {
    draft.status = active ? BinderModelStatus.Active : BinderModelStatus.Archived;
  }

  async save(): Promise<void> {
    const draft = this.draft;
    if (!draft) return;
    this.busy.set(true);
    if (await this.action.run(() => this.service.save(this.editing, draft))) {
      this.draft = null;
      await this.load();
      await this.action.run(() => this.publications.announce());
    }
    this.busy.set(false);
  }

  private async load(): Promise<void> {
    const list = await this.action.run(() => this.service.list());
    if (list) this.models.set(list.value);
  }
}
