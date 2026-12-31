import { col } from '../../../../core/database/collections.js';
import { oid } from '../../../../core/database/objectId.js';
import { HttpError } from '../../../../core/http/HttpError.js';
import { loadTarget } from '../../../review/services/reviewTarget.js';

export const loadSeries = (id) => loadTarget('series', id);

export async function loadCardWithSeries(cardId) {
  const card = await col.cards().findOne({ _id: oid(cardId, 'carte') });
  if (!card || card.ownerId) throw new HttpError(404, 'Carte introuvable');
  const series = await loadSeries(card.seriesId);
  return { card, series };
}
