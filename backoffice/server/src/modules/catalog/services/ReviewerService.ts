import { AppError } from '../../../core/errors/AppError.js';
import type { KibotosClient } from '../../kibotos/services/KibotosClient.js';
import type { StaffRole } from '../../../core/access/StaffRole.js';
import type { StaffService } from '../../staff/services/StaffService.js';
import type { Actor } from '../../../core/access/Actor.js';
import type { StaffView } from '../../staff/types/StaffView.js';
import { ReviewTarget } from '../enums/ReviewTarget.js';

interface ReviewSummary {
  type: ReviewTarget;
  submittedBy: { _id: string; role: StaffRole };
}

/**
 * Le choix du validateur. L'équipe vit ici : c'est le back-office qui dit à
 * Kibôtos qui est la personne choisie, et Kibôtos revérifie son rang.
 */
export class ReviewerService {
  constructor(private readonly staff: StaffService, private readonly kibotos: KibotosClient) {}

  forSubmission(author: Actor, target: ReviewTarget): Promise<StaffView[]> {
    return this.staff.reviewersFor(author, target);
  }

  /** Pour réassigner : qui peut valider l'auteur de l'envoi, pas celui qui réassigne. */
  async forReview(reviewId: string, reader: Actor): Promise<StaffView[]> {
    const review = await this.kibotos.get<ReviewSummary>(`/reviews/${reviewId}`, reader);
    return this.staff.reviewersFor(review.submittedBy, review.type);
  }

  async submit(target: ReviewTarget, id: string, reviewerId: string, message: string | undefined, by: Actor): Promise<unknown> {
    const reviewer = this.pick(await this.forSubmission(by, target), reviewerId);
    const path = target === ReviewTarget.Category ? 'categories' : 'series';
    return this.kibotos.send('POST', `/${path}/${id}/submit`, by, { assignedTo: reviewer, message });
  }

  async reassign(reviewId: string, reviewerId: string, by: Actor): Promise<unknown> {
    const reviewer = this.pick(await this.forReview(reviewId, by), reviewerId);
    return this.kibotos.send('POST', `/reviews/${reviewId}/reassign`, by, { assignedTo: reviewer });
  }

  private pick(eligible: StaffView[], id: string): StaffView {
    const found = eligible.find((s) => s._id === id);
    if (!found) throw new AppError(400, 'Cette personne ne peut pas valider cet envoi');
    return found;
  }
}
