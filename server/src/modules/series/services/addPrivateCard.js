import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { actorOf } from '../../audit/services/audit.js';
import { assertBinderRoom } from '../../binders/services/binderQuota.js';
import { newCard } from '../../cards/domain/newCard.js';
import { choosePosition } from '../../cards/services/choosePosition.js';
import { assertStorageRoom } from '../../media/services/storageQuota.js';
import { writeCardImage } from '../../media/services/writeCardImage.js';
import { refreshSeriesCatalog } from './catalogStats.js';
import { loadOwnSeries } from './loadSeries.js';
import { userStateOf } from './userState.js';

function readPrice(price) {
  if (price === null || price === undefined || price === '') return null;
  const basePriceEur = Number(price);
  if (!Number.isFinite(basePriceEur) || basePriceEur < 0) throw new HttpError(400, '« priceEur » doit être un nombre positif');
  return basePriceEur;
}

/**
 * Ajoute une carte libre à une série privée. Le numéro est attribué à la
 * suite si vous n'en donnez pas.
 */
export async function addPrivateCard({ user, params, body }) {
  const series = await loadOwnSeries(params.id, user);
  const seriesId = series._id;
  if (!String(body?.name ?? '').trim()) throw new HttpError(400, 'Donnez un nom à la carte');

  const index = await choosePosition(seriesId, body.index);
  const basePriceEur = readPrice(body.priceEur);
  // Une carte de plus peut dépasser la capacité du classeur : avant toute écriture.
  await assertBinderRoom(user, seriesId, { cards: (series.totalCards ?? 0) + 1 });
  await assertStorageRoom(user._id, Math.floor(String(body.imageBase64 ?? '').length * 0.75));

  const now = new Date();
  const image = await writeCardImage(series, index, body.imageBase64);
  const doc = newCard(series, body, { index, basePriceEur, image, signature: actorOf(user), now });
  const { insertedId } = await col.cards().insertOne(doc);
  const totalCards = await col.cards().countDocuments({ seriesId });
  await col.series().updateOne({ _id: seriesId }, { $set: { printedTotal: totalCards, updatedAt: now } });
  await refreshSeriesCatalog(seriesId);
  const state = await userStateOf(user._id, seriesId);

  return { card: { ...doc, _id: insertedId }, totalCards, stats: state?.stats ?? null };
}
