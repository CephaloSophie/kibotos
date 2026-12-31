import { ObjectId } from 'mongodb';
import { config } from '../../../core/config/config.js';
import { bulkWrite } from '../../../core/database/bulkWrite.js';
import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { actorOf } from '../../audit/services/audit.js';
import { syncItemSnapshots } from '../../cards/services/syncItemSnapshots.js';
import { imageBaseDirFor } from '../../media/services/imageStorage.js';
import { assertStorageRoom } from '../../media/services/storageQuota.js';
import { importedCard, importedSeries } from '../domain/importedDocuments.js';
import { validateSeriesPayload } from '../domain/seriesPayload.js';
import { indexZip } from '../domain/zipImages.js';
import { refreshSeriesCatalog } from './catalogStats.js';
import { importImages, importLogo, incomingBytes } from './importImages.js';
import { removeAbsentCards } from './removeAbsentCards.js';
import { readGoals } from './seriesGoals.js';

async function assertPrivateSeriesRoom(ownerId) {
  const owned = await col.series().countDocuments({ ownerId });
  if (owned >= config.maxPrivateSeries()) {
    throw new HttpError(409, `Limite de ${config.maxPrivateSeries()} séries privées atteinte`);
  }
}

/**
 * Importe (ou met à jour) une série complète.
 *
 * @param {object} payload    JSON au format modèle
 * @param {Buffer|null} zipBuffer  archive d'images optionnelle
 * @param {'merge'|'replace'} mode
 * @param {object} opts
 *   - ownerId     null pour le catalogue, l'id du collectionneur pour une série privée
 *   - categoryId  catégorie de la série (obligatoire)
 *   - actor       compte qui importe (signature des modifications)
 *   - status      statut d'une série **créée** par l'import ('draft', 'published'…)
 *   - guard(existing)  vérifie les droits sur une série existante, avant toute écriture
 */
export async function importSeries(payload, zipBuffer = null, mode = 'merge', opts = {}) {
  const { ownerId = null, categoryId, actor = null, status = 'published', guard } = opts;
  if (!categoryId) throw new HttpError(400, 'Choisissez la catégorie de la série');

  const { series: meta, cards, setNumber } = validateSeriesPayload(payload);
  const language = String(meta.language ?? meta.langue ?? 'FR').toUpperCase().slice(0, 5);
  const zipIndex = zipBuffer ? indexZip(zipBuffer) : null;

  const key = { ownerId, categoryId, setNumber, language };
  const existing = await col.series().findOne(key);
  if (guard) await guard(existing);
  const goals = meta.goals !== undefined ? await readGoals(meta.goals, existing?._id, cards) : null;
  if (!existing && ownerId) await assertPrivateSeriesRoom(ownerId);
  if (ownerId) await assertStorageRoom(ownerId, incomingBytes(cards, meta.logo, zipIndex));

  // L'identifiant d'abord : les visuels vont dans le dossier de leur série.
  const seriesId = existing?._id ?? new ObjectId();
  const imageBaseDir = existing?.imageBaseDir ?? imageBaseDirFor({ ownerId, seriesId });
  const target = { _id: seriesId, imageBaseDir };
  const isPrivate = Boolean(ownerId);
  const { imageOf, report } = await importImages(cards, target, { zipIndex, isPrivate });
  const logo = await importLogo(meta.logo, target, { isPrivate });

  const signature = actorOf(actor);
  const now = new Date();
  const published = isPrivate || (existing?.status ?? status) === 'published';
  const series = await col.series().findOneAndUpdate(
    { _id: seriesId },
    {
      $set: importedSeries(meta, { setNumber, cardCount: cards.length, goals, logo, now, signature }),
      $setOnInsert: {
        ...key,
        imageBaseDir,
        notes: meta.notes ?? null,
        status: isPrivate ? 'published' : status,
        totalCards: cards.length,
        catalogValueEur: 0,
        createdAt: now,
        createdBy: signature,
        ...(published ? { publishedAt: now, publishedBy: signature } : {}),
        ...(logo ? {} : { logo: null }),
      },
    },
    { upsert: true, returnDocument: 'after' },
  );

  const keptOwned = existing && mode === 'replace' ? await removeAbsentCards(seriesId, cards) : 0;

  await bulkWrite(col.cards(), cards.map((card) => ({
    updateOne: {
      filter: { seriesId, index: card.index },
      update: {
        $set: importedCard(card, {
          series: { ...series, ...key }, language, published, image: imageOf(card), keepImage: Boolean(existing), now, signature,
        }),
        $setOnInsert: { createdAt: now, createdBy: signature },
      },
      upsert: true,
    },
  })));

  // Les instantanés gardés dans les collections suivent la carte, pour tous les
  // collectionneurs qui la possèdent.
  await syncItemSnapshots(seriesId);
  await refreshSeriesCatalog(seriesId);

  return {
    seriesId,
    series: await col.series().findOne({ _id: seriesId }),
    cardsImported: cards.length,
    mode,
    created: !existing,
    keptOwned,
    ...report,
  };
}
