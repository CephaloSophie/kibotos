import { col } from '../../../../core/database/collections.js';
import { audit } from '../../../audit/services/audit.js';
import { assertCanEditSeries } from '../../../review/domain/editRights.js';
import { publishDirectly } from '../../../review/services/publishDirectly.js';
import { readSeriesPayload } from '../../../series/domain/readSeriesPayload.js';
import { importSeries } from '../../../series/services/importSeries.js';
import { rightsOn } from '../domain/seriesRights.js';
import { publishedCategoryId } from './publishedCategoryId.js';

/**
 * Import d'une série dans le catalogue, depuis un JSON (visuels en base64 dans
 * le JSON, ou dans une archive ZIP). Une nouvelle série arrive en brouillon ;
 * une série existante n'est complétée que si l'on a le droit de la modifier.
 */
export async function importCatalogSeries(request) {
    const payload = readSeriesPayload(request);
    const categoryId = await publishedCategoryId(request.body?.categoryId);
    const mode = request.body?.mode === 'replace' ? 'replace' : 'merge';

    const result = await importSeries(payload, request.files?.images?.[0]?.buffer ?? null, mode, {
      ownerId: null,
      categoryId,
      actor: request.user,
      status: 'draft',
      guard: async (existing) => { if (existing) assertCanEditSeries(request.user, existing); },
    });
    await audit(request.user, result.created ? 'series.import' : 'series.reimport', {
      type: 'series', id: result.seriesId, label: result.series.name,
    }, {
      meta: {
        mode, cards: result.cardsImported, images: result.imagesWritten, missingImages: result.imagesMissing.length,
      },
    });

    const publish = request.body?.publish === true || request.body?.publish === 'true';
    if (publish && result.series.status !== 'published') await publishDirectly(request.user, 'series', result.seriesId);

    const fresh = await col.series().findOne({ _id: result.seriesId });
    return { ...result, series: { ...fresh, rights: rightsOn(request.user, fresh) } };
  }
