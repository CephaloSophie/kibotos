import { Injectable, inject } from '@angular/core';
import { ApiService, type QueryParams } from '../../../core/api/api.service';
import type { Page } from '../../../core/api/page.model';
import { ReviewTarget } from '../enums/review-target.enum';
import type { Review } from '../models/review.model';
import type { Reviewer } from '../models/reviewer.model';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly api = inject(ApiService);

  page(params: QueryParams): Promise<Page<Review>> { return this.api.get('/catalog/reviews', params); }

  async reviewers(type: ReviewTarget, reviewId: string | null): Promise<Reviewer[]> {
    return (await this.api.get<{ data: Reviewer[] }>('/catalog/reviewers', { type, review: reviewId })).data;
  }

  submit(type: ReviewTarget, id: string, reviewerId: string, message: string): Promise<unknown> {
    return this.api.post(`/catalog/${type === ReviewTarget.Category ? 'categories' : 'series'}/${id}/submit`, { reviewerId, message });
  }

  reassign(id: string, reviewerId: string): Promise<unknown> { return this.api.post(`/catalog/reviews/${id}/reassign`, { reviewerId }); }
  decide(id: string, decision: 'approve' | 'reject', comment: string): Promise<unknown> { return this.api.post(`/catalog/reviews/${id}/${decision}`, { comment }); }
}
