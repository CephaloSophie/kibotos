import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';

export async function loadReview(id) {
  const review = await col.reviews().findOne({ _id: oid(id, 'validation') });
  if (!review) throw new HttpError(404, 'Validation introuvable');
  return review;
}
