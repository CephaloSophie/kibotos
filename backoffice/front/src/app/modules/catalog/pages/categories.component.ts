import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [EmptyComponent, FormsModule, ColorFieldComponent, IconComponent, PageHeaderComponent, ReviewerPickerComponent, StatusBadgeComponent],
  templateUrl: './categories.component.html',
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
