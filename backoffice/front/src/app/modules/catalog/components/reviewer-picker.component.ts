import { ChangeDetectionStrategy, Component, inject, input, output, signal, type OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActionService } from '../../../shared/services/action.service';
import { type ReviewTarget } from '../enums/review-target.enum';
import type { Reviewer } from '../models/reviewer.model';
import { ReviewService } from '../services/review.service';

/** À qui confier une validation : seules les personnes d'un rang suffisant sont proposées. */
@Component({
  selector: 'bo-reviewer-picker',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule],
  template: `
    <form class="card stack" (ngSubmit)="picked.emit({ reviewerId, message })">
      <h2 class="section-title">{{ reviewId() ? 'Réassigner la validation' : 'Envoyer en validation' }}</h2>
      @if (loaded() && !people().length) {
        <div class="warning-box">Personne dans l'équipe n'a un rang suffisant pour valider cet envoi.</div>
      }
      <div class="fields">
        <div class="form-field"><label for="rp-who">Confier à</label><select id="rp-who" name="reviewer" [(ngModel)]="reviewerId" required>
          @for (p of people(); track p._id) { <option [value]="p._id">{{ p.displayName }}, {{ p.roleLabel }}</option> }</select></div>
        @if (!reviewId()) { <div class="form-field"><label for="rp-msg">Message (facultatif)</label><input id="rp-msg" name="message" [(ngModel)]="message" maxlength="1000"></div> }
      </div>
      <div class="btn-row end"><button type="button" class="btn btn-ghost" (click)="cancelled.emit()">Annuler</button>
        <button class="btn btn-primary" [disabled]="!reviewerId">{{ reviewId() ? 'Réassigner' : 'Envoyer' }}</button></div>
    </form>
  `,
})
export class ReviewerPickerComponent implements OnInit {
  private readonly reviews = inject(ReviewService);
  private readonly action = inject(ActionService);
  readonly type = input.required<ReviewTarget>();
  readonly reviewId = input<string | null>(null);
  readonly picked = output<{ reviewerId: string; message: string }>();
  readonly cancelled = output<void>();
  readonly people = signal<Reviewer[]>([]);
  readonly loaded = signal(false);
  reviewerId = '';
  message = '';

  async ngOnInit(): Promise<void> {
    const found = await this.action.run(() => this.reviews.reviewers(this.type(), this.reviewId()));
    if (!found) return;
    this.people.set(found.value);
    this.reviewerId = found.value[0]?._id ?? '';
    this.loaded.set(true);
  }
}
