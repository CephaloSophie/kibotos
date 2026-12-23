import { col } from '../../../../core/database/collections.js';
import { HttpError } from '../../../../core/http/HttpError.js';
import { audit } from '../../../audit/services/audit.js';
import { assertCanEditSeries } from '../../../review/domain/editRights.js';
import { markSeriesStale } from '../../../series/services/statsQueue.js';
import { loadCardWithSeries } from './loadCatalogSeries.js';

export async function deleteCatalogCard({ user, params }) {
  const { card, series } = await loadCardWithSeries(params.cardId);
  assertCanEditSeries(user, series);
  const collectors = await col.items().countDocuments({ cardId: card._id });
  if (collectors) throw new HttpError(409, `${collectors} collectionneur(s) possèdent cette carte : elle ne peut pas être supprimée`);

  await col.cards().deleteOne({ _id: card._id });
  await markSeriesStale(series._id);
  await audit(user, 'card.delete', {
    type: 'card', id: card._id, label: `${card.number} ${card.name}`, seriesId: series._id,
  });
  return { deleted: true };
}
