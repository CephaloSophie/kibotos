import { submitForReview } from '../../../review/services/submitForReview.js';

export async function submitSeries({ user, params, body }) {
  const review = await submitForReview(user, 'series', params.id, {
    assignedTo: body?.assignedTo, message: body?.message,
  });
  return review;
}
