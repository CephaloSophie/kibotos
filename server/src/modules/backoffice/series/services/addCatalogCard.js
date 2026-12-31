import { col } from '../../../../core/database/collections.js';
import { HttpError } from '../../../../core/http/HttpError.js';
import { actorOf, audit } from '../../../audit/services/audit.js';
import { can } from '../../../auth/domain/roles.js';
import { newCard } from '../../../cards/domain/newCard.js';
import { choosePosition } from '../../../cards/services/choosePosition.js';
import { writeCardImage } from '../../../media/services/writeCardImage.js';
import { assertCanEditSeries } from '../../../review/domain/editRights.js';
import { markSeriesStale } from '../../../series/services/statsQueue.js';
import { parsePrice } from '../domain/readPrice.js';
import { loadSeries } from './loadCatalogSeries.js';

export async function addCatalogCard({ user, params, body }) {
  const series = await loadSeries(params.id);
  assertCanEditSeries(user, series);
  if (!String(body?.name ?? '').trim()) throw new HttpError(400, 'Donnez un nom à la carte');

  const index = await choosePosition(series._id, body.index);
  const basePriceEur = parsePrice(body.basePriceEur ?? body.priceEur);
  if (basePriceEur !== null && series.status === 'published' && !can(user, 'card.price')) {
    throw new HttpError(403, 'Les prix d\'une série publiée sont fixés par un super administrateur');
  }

  const now = new Date();
  const signature = actorOf(user);
  const image = await writeCardImage(series, index, body.imageBase64);
  const doc = newCard(series, body, { index, basePriceEur, image, signature, now });
  const { insertedId } = await col.cards().insertOne(doc);
  await col.series().updateOne({ _id: series._id }, { $set: { updatedAt: now, updatedBy: signature } });
  await markSeriesStale(series._id);
  await audit(user, 'card.create', {
    type: 'card', id: insertedId, label: `${doc.number} ${doc.name}`, seriesId: series._id,
  });
  return { ...doc, _id: insertedId, collectors: 0 };
}
