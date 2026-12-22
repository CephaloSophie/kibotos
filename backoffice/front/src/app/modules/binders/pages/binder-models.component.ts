import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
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
  imports: [EmptyComponent, DecimalPipe, FormsModule, IconComponent, PageHeaderComponent],
  template: `
    <k-page-header title="Modèles de classeurs" icon="book" subtitle="Combien de cartes un classeur contient, et combien de diamants il coûte.">
      <button class="btn btn-primary" (click)="edit(null)"><k-icon name="plus" [size]="14" /> Nouveau modèle</button>
    </k-page-header>

    @if (draft; as d) {
      <form class="card stack" (ngSubmit)="save()">
        <h2 class="section-title">{{ editing ? 'Modifier « ' + editing.name + ' »' : 'Nouveau modèle' }}</h2>
        <div class="fields">
          <div class="form-field"><label for="b-name">Nom</label><input id="b-name" name="name" [(ngModel)]="d.name" maxlength="60" required></div>
          <div class="form-field"><label for="b-cap">Nombre de cartes</label><input id="b-cap" name="capacity" type="number" min="1" [(ngModel)]="d.capacity" placeholder="Sans limite">
            <small>Une série entre dans ce classeur si elle a au plus ce nombre de cartes.</small></div>
          <div class="form-field"><label for="b-price">Prix en diamants</label><input id="b-price" name="price" type="number" min="1" [(ngModel)]="d.priceDiamonds" placeholder="Pas de conversion">
            <small>Vide : seulement par une offre de la boutique.</small></div>
          <div class="form-field"><label for="b-order">Ordre</label><input id="b-order" name="order" type="number" min="0" [(ngModel)]="d.order" required></div>
          <div class="form-field wide"><label for="b-desc">Description</label><input id="b-desc" name="description" [(ngModel)]="d.description" maxlength="300"></div>
        </div>
        <label class="form-check"><input type="checkbox" name="active" [ngModel]="d.status === 'active'" (ngModelChange)="setActive(d, $event)"><span>Proposé aux joueurs
          <small>Décoché, il est archivé : les joueurs qui en ont un le gardent.</small></span></label>
        <div class="btn-row end">
          <button type="button" class="btn btn-ghost" (click)="draft = null">Annuler</button>
          <button class="btn btn-primary" [disabled]="busy() || !d.name.trim()">Enregistrer</button>
        </div>
      </form>
    }

    <div class="card table-card">
      <table>
        <thead><tr><th>Modèle</th><th class="num">Cartes</th><th class="num">Diamants</th><th>État</th><th></th></tr></thead>
        <tbody>
          @for (m of models(); track m._id) {
            <tr>
              <td><span class="strong">{{ m.name }}</span><span class="cell-sub">{{ m.description }}</span></td>
              <td class="num">{{ m.capacity === null ? 'Sans limite' : (m.capacity | number) }}</td>
              <td class="num">{{ m.priceDiamonds === null ? '—' : (m.priceDiamonds | number) }}</td>
              <td><span class="badge {{ m.status === 'active' ? 'success' : 'draft' }}">{{ m.status === 'active' ? 'Proposé' : 'Archivé' }}</span></td>
              <td><div class="btn-row end"><button class="btn btn-ghost btn-sm" (click)="edit(m)" [attr.aria-label]="'Modifier ' + m.name"><k-icon name="edit" [size]="14" /></button></div></td>
            </tr>
          } @empty { <tr><td colspan="5" class="empty-state"><bo-empty>Aucun modèle : les diamants ne servent encore qu'aux offres de la boutique.</bo-empty></td></tr> }
        </tbody>
      </table>
    </div>
  `,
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
