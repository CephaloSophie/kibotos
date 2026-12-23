import express from 'express';
import { respond } from '../../../core/http/respond.js';
import { approveReview } from './services/approveReview.js';
import { getReview } from './services/getReview.js';
import { listReviews } from './services/listReviews.js';
import { reassignReviewTo } from './services/reassignReviewTo.js';
import { rejectReview } from './services/rejectReview.js';

export const reviewsAdminRoutes = express.Router();

reviewsAdminRoutes.get('/', respond(listReviews));
reviewsAdminRoutes.get('/:id', respond(getReview));
reviewsAdminRoutes.post('/:id/approve', respond(approveReview));
reviewsAdminRoutes.post('/:id/reject', respond(rejectReview));
reviewsAdminRoutes.post('/:id/reassign', respond(reassignReviewTo));
