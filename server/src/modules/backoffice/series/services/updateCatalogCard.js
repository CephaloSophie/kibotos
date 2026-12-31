import { col } from '../../../../core/database/collections.js';
import { HttpError } from '../../../../core/http/HttpError.js';
import { actorOf, audit, diff } from '../../../audit/services/audit.js';
import { can } from '../../../auth/domain/roles.js';
import { syncItemSnapshots } from '../../../cards/services/syncItemSnapshots.js';
import { decodeBase64Image } from '../../../media/domain/imageFormats.js';
import { writeSeriesImage } from '../../../media/services/imageStorage.js';
import { assertCanEditSeries } from '../../../review/domain/editRights.js';
import { refreshSeriesTotals } from '../../../series/services/catalogStats.js';
import { markSeriesStale } from '../../../series/services/statsQueue.js';
import { readCardChanges } from '../domain/readCardChanges.js';
import { loadCardWithSeries } from './loadCatalogSeries.js';

/** La position demandée est-elle libre ? */
async function assertFreePosition(seriesId, index) {
  const taken = await col.cards().findOne({ seriesId, index }, { projection: { _id: 1 } });
  if (taken) throw new HttpError(409, `La position ${index} est déjà prise`);
}

/** Le visuel envoyé (écrit sur le disque), `null` s'il est retiré, `undefined` s'il ne change pas. */
async function newImage(series, index, { imageBase64, removeImage }) {
  if (!imageBase64) return removeImage ? null : undefined;
  const { buf, ext } = decodeBase64Image(imageBase64, 'Visuel');
  return writeSeriesImage(series, `${String(index).padStart(3, '0')}-${Date.now().toString(36)}`, buf, ext);
}

export async function updateCatalogCard({ user, params, body }) {
  const { card, series } = await loadCardWithSeries(params.cardId);
  const b = body ?? {};
  const next = readCardChanges(b, card);
  if (next.index !== undefined && next.index !== card.index) await assertFreePosition(series._id, next.index);

  const priceChanged = next.basePriceEur !== undefined && next.basePriceEur !== (card.basePriceEur ?? null);
  const otherChange = Object.keys(next).some((k) => !['basePriceEur', 'priceEur'].includes(k))
    || b.imageBase64 || b.removeImage;

  // Un prix publié se fixe par un super administrateur ; le reste suit les droits d'édition.
  if (priceChanged && series.status === 'published' && !can(user, 'card.price')) {
    throw new HttpError(403, 'Les prix d\'une série publiée sont fixés par un super administrateur');
  }
  if (otherChange || (priceChanged && series.status !== 'published')) assertCanEditSeries(user, series);

  const image = await newImage(series, next.index ?? card.index, b);
  if (image !== undefined) next.image = image;

  const changes = diff(card, { ...card, ...next }, CARD_FIELDS);
  if (!changes.length) return card;

  const now = new Date();
  const signature = actorOf(user);
  await col.cards().updateOne({ _id: card._id }, { $set: { ...next, updatedAt: now, updatedBy: signature } });
  await col.series().updateOne({ _id: series._id }, { $set: { updatedAt: now, updatedBy: signature } });

  await syncItemSnapshots(series._id, [card._id]);
  // Un nom ou un visuel ne change aucun compteur de collectionneur ; un prix, si,
  // et une position ou un tirage dès qu'un objectif de la série les regarde.
  const goalsMove = series.goals?.length && changes.some((c) => ['index', 'versions'].includes(c.field));
  if (priceChanged || goalsMove) await markSeriesStale(series._id);
  else await refreshSeriesTotals(series._id);

  const label = `${next.number ?? card.number} ${next.name ?? card.name}`;
  const priceOnly = changes.every((c) => c.field === 'basePriceEur');
  await audit(user, priceOnly ? 'card.price' : 'card.update', {
    type: 'card', id: card._id, label, seriesId: series._id,
  }, { changes });

  const fresh = await col.cards().findOne({ _id: card._id });
  const collectors = await col.items().countDocuments({ cardId: card._id });
  return { ...fresh, collectors };
}

const CARD_FIELDS = ['index', 'number', 'name', 'rarity', 'illustrator', 'basePriceEur', 'versions', 'image'];
