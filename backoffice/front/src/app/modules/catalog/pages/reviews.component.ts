import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EMPTY_PAGE, type Page } from '../../../core/api/page.model';
import { AuthService } from '../../../core/auth/auth.service';
import { Permission } from '../../../core/auth/permission.enum';
import { ChipGroupComponent } from '../../../shared/components/chip-group.component';
import { EmptyComponent } from '../../../shared/components/empty.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { PaginatorComponent } from '../../../shared/components/paginator.component';
import { SignatureLineComponent } from '../../../shared/components/signature-line.component';
import { ActionService } from '../../../shared/services/action.service';
import { DialogService } from '../../../shared/services/dialog.service';
import { ReviewerPickerComponent } from '../components/reviewer-picker.component';
import { StatusBadgeComponent } from '../components/status-badge.component';
import type { Review } from '../models/review.model';
import { ReviewService } from '../services/review.service';

@Component({
  selector: 'bo-reviews',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [EmptyComponent, RouterLink, ChipGroupComponent, PageHeaderComponent, PaginatorComponent, SignatureLineComponent, ReviewerPickerComponent, StatusBadgeComponent],
  template: `
    <k-page-header title="Validations" icon="check-circle" subtitle="Chaque envoi est confié à une personne ; personne ne valide le sien." />
    <div class="filters">
      <k-chip-group [items]="boxes" [value]="box" (valueChange)="box = $event; load(1)" ariaLabel="Boîte" />
      <k-chip-group [items]="states" [value]="status" (valueChange)="status = $event; load(1)" ariaLabel="État" />
    </div>
    <div class="stack">
      @for (r of page().data; track r._id) {
        <article class="card">
          <div class="head">
            <div>
              <p class="btn-row"><span class="muted">{{ r.type === 'category' ? 'Catégorie' : 'Série' }}</span><bo-status-badge [status]="r.status" /></p>
              <h2 class="section-title"><a [routerLink]="r.type === 'category' ? '/categories' : ['/series', r.targetId]">{{ r.label }}</a></h2>
              <bo-signature [by]="r.submittedBy" [at]="r.submittedAt" verb="Envoyée par" />
              <span class="cell-sub">Confiée à {{ r.assignedTo.displayName }}</span>
              @if (r.decidedBy) { <bo-signature [by]="r.decidedBy" [at]="r.decidedAt" verb="Tranchée par" /> }
            </div>
            @if (r.status === 'pending' && mayAct(r)) {
              <div class="btn-row">
                <button class="btn btn-ghost btn-sm" (click)="moving.set(moving() === r._id ? null : r._id)">Réassigner</button>
                @if (mayDecide(r)) { <button class="btn btn-danger btn-sm" (click)="decide(r, 'reject')">Refuser</button><button class="btn btn-success btn-sm" (click)="decide(r, 'approve')">Valider</button> }
              </div>
            }
          </div>
          @if (r.message) { <p class="quote">« {{ r.message }} »</p> }
          @if (r.comment) { <p class="quote">Réponse : « {{ r.comment }} »</p> }
          @if (moving() === r._id) { <bo-reviewer-picker [type]="r.type" [reviewId]="r._id" (picked)="reassign(r, $event.reviewerId)" (cancelled)="moving.set(null)" /> }
        </article>
      } @empty { <div class="card empty-state"><bo-empty>Rien dans cette liste.</bo-empty></div> }
    </div>
    <k-paginator [page]="page().meta.page" [pages]="page().meta.pages" [total]="page().meta.total" [pageSize]="20" [sizes]="[20]" (pageChange)="load($event)" />
  `,
  styles: [`
    .head { display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; align-items: flex-start; }
    .quote { margin-top: 10px; padding: 8px 12px; background: var(--bg-elevated); border-radius: 8px; font-size: var(--fs-sm); }
  `],
})
export class ReviewsComponent {
  private readonly service = inject(ReviewService);
  private readonly auth = inject(AuthService);
  private readonly action = inject(ActionService);
  private readonly dialog = inject(DialogService);
  readonly page = signal<Page<Review>>(EMPTY_PAGE);
  readonly moving = signal<string | null>(null);
  readonly boxes = [
    { value: 'assigned', label: 'Confiées à moi' }, { value: 'sent', label: 'Envoyées par moi' },
    ...(this.auth.can(Permission.ReviewDecide) ? [{ value: 'all', label: 'Toutes' }] : []),
  ];
  readonly states = [
    { value: 'pending', label: 'En attente' }, { value: 'approved', label: 'Validées' }, { value: 'rejected', label: 'Refusées' }, { value: 'withdrawn', label: 'Retirées' }, { value: '', label: 'Tout' },
  ];
  box = 'assigned';
  status = 'pending';

  constructor() { void this.load(1); }

  mayAct(r: Review): boolean { return r.assignedTo._id === this.auth.staff()?._id || this.auth.can(Permission.CategoryManage); }
  mayDecide(r: Review): boolean { return this.mayAct(r) && r.submittedBy._id !== this.auth.staff()?._id; }

  async load(page: number): Promise<void> {
    const found = await this.action.run(() => this.service.page({ box: this.box, status: this.status, page, limit: 20 }));
    if (found) this.page.set(found.value);
  }

  async decide(r: Review, decision: 'approve' | 'reject'): Promise<void> {
    const approve = decision === 'approve';
    const comment = await this.dialog.prompt({
      title: approve ? `Valider « ${r.label} » ?` : `Refuser « ${r.label} » ?`,
      message: approve ? 'Elle devient visible de tous les joueurs.' : 'L\'auteur la retrouve avec votre commentaire et peut la renvoyer.',
      label: approve ? 'Commentaire (facultatif)' : 'Ce qu\'il faut corriger',
      confirmLabel: approve ? 'Valider' : 'Refuser',
      validate: (v) => (approve || v.trim() ? null : 'Dites ce qu\'il faut corriger'),
    });
    if (comment === null) return;
    if (await this.action.run(() => this.service.decide(r._id, decision, comment), approve ? 'Validée et publiée' : 'Renvoyée à son auteur')) await this.load(this.page().meta.page);
  }

  async reassign(r: Review, reviewerId: string): Promise<void> {
    if (!(await this.action.run(() => this.service.reassign(r._id, reviewerId), 'Validation réassignée'))) return;
    this.moving.set(null);
    await this.load(this.page().meta.page);
  }
}
