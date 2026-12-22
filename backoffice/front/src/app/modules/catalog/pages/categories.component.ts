import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ColorFieldComponent } from '../../../shared/components/color-field.component';
import { EmptyComponent } from '../../../shared/components/empty.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ActionService } from '../../../shared/services/action.service';
import { DialogService } from '../../../shared/services/dialog.service';
import { ReviewerPickerComponent } from '../components/reviewer-picker.component';
import { StatusBadgeComponent } from '../components/status-badge.component';
import { ReviewTarget } from '../enums/review-target.enum';
import type { Category, CategoryDraft } from '../models/category.model';
import { CategoryService } from '../services/category.service';
import { ReviewService } from '../services/review.service';

@Component({
  selector: 'bo-categories',
  imports: [EmptyComponent, FormsModule, ColorFieldComponent, IconComponent, PageHeaderComponent, ReviewerPickerComponent, StatusBadgeComponent],
  template: `
    <k-page-header title="Catégories" icon="grid" subtitle="Le niveau au-dessus des séries : un jeu, un éditeur.">
      <button class="btn btn-primary" (click)="edit(null)"><k-icon name="plus" [size]="14" /> Nouvelle catégorie</button>
    </k-page-header>
    @if (draft; as d) {
      <form class="card stack" (ngSubmit)="save()">
        <h2 class="section-title">{{ editing ? 'Modifier « ' + editing.name + ' »' : 'Nouvelle catégorie' }}</h2>
        <div class="fields">
          <div class="form-field"><label for="c-name">Nom</label><input id="c-name" name="name" [(ngModel)]="d.name" maxlength="60" required></div>
          <div class="form-field"><label for="c-pub">Éditeur</label><input id="c-pub" name="publisher" [(ngModel)]="d.publisher" maxlength="60" placeholder="Konami, Panini…"></div>
          <div class="form-field"><label for="c-icon">Icône</label><input id="c-icon" name="icon" [(ngModel)]="d.icon" maxlength="8"><small>Un émoji.</small></div>
          <div class="form-field"><k-color-field label="Couleur" [optional]="true" [value]="d.color" (valueChange)="d.color = $event" /></div>
          <div class="form-field"><label for="c-order">Ordre</label><input id="c-order" name="order" type="number" min="0" [(ngModel)]="d.order"></div>
          <div class="form-field wide"><label for="c-desc">Description</label><input id="c-desc" name="description" [(ngModel)]="d.description" maxlength="300"></div>
        </div>
        <div class="btn-row end"><button type="button" class="btn btn-ghost" (click)="draft = null">Annuler</button><button class="btn btn-primary" [disabled]="!d.name.trim()">Enregistrer</button></div>
      </form>
    }
    @if (sending(); as c) { <bo-reviewer-picker [type]="target" (picked)="submit(c, $event)" (cancelled)="sending.set(null)" /> }
    <div class="card table-card">
      <table>
        <thead><tr><th>Catégorie</th><th>Éditeur</th><th>État</th><th class="num">Séries</th><th class="num">Joueurs</th><th></th></tr></thead>
        <tbody>
          @for (c of categories(); track c._id) {
            <tr>
              <td><span class="strong">{{ c.icon }} {{ c.name }}</span><span class="cell-sub">{{ c.description }}</span></td>
              <td>{{ c.publisher ?? '—' }}</td><td><bo-status-badge [status]="c.status" /></td>
              <td class="num">{{ c.seriesTotal }}</td><td class="num">{{ c.followers }}</td>
              <td><div class="btn-row end">
                @if (c.rights.withdraw) { <button class="btn btn-ghost btn-sm" (click)="run(service.withdraw(c._id), 'Envoi retiré')">Retirer</button> }
                @if (c.rights.submit && !c.rights.publish) { <button class="btn btn-ghost btn-sm" (click)="sending.set(c)">Envoyer</button> }
                @if (c.rights.publish) { <button class="btn btn-secondary btn-sm" (click)="run(service.publish(c._id), 'Catégorie publiée')">Publier</button> }
                @if (c.rights.edit) { <button class="btn btn-ghost btn-sm" (click)="edit(c)" [attr.aria-label]="'Modifier ' + c.name"><k-icon name="edit" [size]="14" /></button> }
                @if (c.rights.delete && !c.seriesTotal) { <button class="btn btn-ghost btn-sm" (click)="remove(c)" [attr.aria-label]="'Supprimer ' + c.name"><k-icon name="trash" [size]="14" /></button> }
              </div></td>
            </tr>
          } @empty { <tr><td colspan="6" class="empty-state"><bo-empty>Aucune catégorie.</bo-empty></td></tr> }
        </tbody>
      </table>
    </div>
  `,
})
export class CategoriesComponent {
  readonly service = inject(CategoryService);
  private readonly reviews = inject(ReviewService);
  private readonly action = inject(ActionService);
  private readonly dialog = inject(DialogService);
  readonly target = ReviewTarget.Category;
  readonly categories = signal<Category[]>([]);
  readonly sending = signal<Category | null>(null);
  editing: Category | null = null;
  draft: CategoryDraft | null = null;

  constructor() { void this.load(); }

  edit(c: Category | null): void {
    this.editing = c;
    this.draft = { name: c?.name ?? '', publisher: c?.publisher ?? '', description: c?.description ?? '', icon: c?.icon ?? '', color: c?.color ?? '', order: c?.order ?? 100 };
  }

  async save(): Promise<void> {
    const draft = this.draft;
    if (draft && await this.run(this.service.save(this.editing?._id ?? null, draft), 'Catégorie enregistrée')) this.draft = null;
  }

  async submit(c: Category, { reviewerId, message }: { reviewerId: string; message: string }): Promise<void> {
    if (await this.run(this.reviews.submit(this.target, c._id, reviewerId, message), 'Envoyée en validation')) this.sending.set(null);
  }

  async remove(c: Category): Promise<void> {
    if (await this.dialog.confirm({ title: `Supprimer « ${c.name} » ?`, message: 'Les joueurs qui la suivent ne la verront plus.', confirmLabel: 'Supprimer' })) {
      await this.run(this.service.remove(c._id), 'Catégorie supprimée');
    }
  }

  async run(task: Promise<unknown>, done: string): Promise<boolean> {
    const ok = await this.action.run(() => task, done);
    if (ok) await this.load();
    return !!ok;
  }

  private async load(): Promise<void> {
    const list = await this.action.run(() => this.service.list());
    if (list) this.categories.set(list.value);
  }
}
