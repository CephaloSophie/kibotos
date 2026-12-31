import { submitForReview } from '../../../review/services/submitForReview.js';

export async function submitCategory({ user, params, body }) {
  const review = await submitForReview(user, 'category', params.id, {
    assignedTo: body?.assignedTo, message: body?.message,
  });
  return review;
}
