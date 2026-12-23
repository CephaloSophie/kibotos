import { decideReview } from '../../../review/services/decideReview.js';

export async function approveReview({ user, params, body }) {
  return await decideReview(user, params.id, 'approved', body?.comment);
}
