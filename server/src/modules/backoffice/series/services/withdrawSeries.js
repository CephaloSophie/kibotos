import { withdrawReview } from '../../../review/services/withdrawReview.js';

export async function withdrawSeries({ user, params }) {
  await withdrawReview(user, 'series', params.id);
  return { ok: true };
}
