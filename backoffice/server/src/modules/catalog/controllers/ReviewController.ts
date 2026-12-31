import type { Request, Response } from 'express';
import { z } from 'zod';
import { idParam } from '../../../core/http/param.js';
import { validate } from '../../../core/http/validate.js';
import { actorOf } from '../../../core/access/actorOf.js';
import { submitSchema } from '../dtos/submitSchema.js';
import { ReviewTarget } from '../enums/ReviewTarget.js';
import type { ReviewerService } from '../services/ReviewerService.js';

const reviewersQuery = z.object({
  type: z.enum(ReviewTarget).catch(ReviewTarget.Series),
  review: z.string().regex(/^[a-f\d]{24}$/).optional().catch(undefined),
});

export class ReviewController {
  constructor(private readonly reviewers: ReviewerService) {}

  listReviewers = async (req: Request, res: Response): Promise<void> => {
    const { type, review } = validate(reviewersQuery, req.query);
    const actor = actorOf(req);
    res.json({ data: review ? await this.reviewers.forReview(review, actor) : await this.reviewers.forSubmission(actor, type) });
  };

  submit = (target: ReviewTarget) => async (req: Request, res: Response): Promise<void> => {
    const { reviewerId, message } = validate(submitSchema, req.body);
    res.status(201).json(await this.reviewers.submit(target, idParam(req), reviewerId, message, actorOf(req)));
  };

  reassign = async (req: Request, res: Response): Promise<void> => {
    const { reviewerId } = validate(submitSchema, req.body);
    res.json(await this.reviewers.reassign(idParam(req), reviewerId, actorOf(req)));
  };
}
