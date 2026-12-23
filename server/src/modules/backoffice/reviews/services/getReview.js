import { loadReview } from '../../../review/services/loadReview.js';

export async function getReview({ params }) {
  return await loadReview(params.id);
}
