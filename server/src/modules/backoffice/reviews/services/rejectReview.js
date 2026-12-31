import { decideReview } from '../../../review/services/decideReview.js';

export async function rejectReview({ user, params, body }) {
  return await decideReview(user, params.id, 'rejected', body?.comment);
}
