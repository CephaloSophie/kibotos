import { withdrawReview } from '../../../review/services/withdrawReview.js';

export async function withdrawCategory({ user, params }) {
  await withdrawReview(user, 'category', params.id);
  return { ok: true };
}
