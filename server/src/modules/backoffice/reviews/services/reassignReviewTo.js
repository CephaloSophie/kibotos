import { reassignReview } from '../../../review/services/reassignReview.js';

export async function reassignReviewTo({ user, params, body }) {
  return await reassignReview(user, params.id, body?.assignedTo);
}
