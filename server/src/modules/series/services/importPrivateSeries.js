import { binderLimitMessage, binderRoom, unplacedOf } from '../../binders/services/binderQuota.js';
import { publishedCategory } from '../../categories/services/publishedCategory.js';
import { readSeriesPayload } from '../domain/readSeriesPayload.js';
import { importSeries } from './importSeries.js';
import { setUserState } from './setUserState.js';
import { refreshUserSeriesStats } from './userStats.js';

/**
 * Import d'une série **privée** : elle n'est visible que de celui qui
 * l'importe. Le catalogue partagé, lui, se prépare dans l'administration.
 */
export async function importPrivateSeries(request) {
    const payload = readSeriesPayload(request);
    const mode = request.body?.mode === 'replace' ? 'replace' : 'merge';
    const categoryId = await publishedCategory(request.body?.categoryId, request.scope.categoryId ?? request.user.categoryIds?.[0]);
    const zip = request.files?.images?.[0]?.buffer ?? null;

    const unplaced = await unplacedOf(request.user);
    const result = await importSeries(payload, zip, mode, {
      ownerId: request.user._id,
      categoryId,
      actor: request.user,
      status: 'published',
    });
    // Importée, elle est suivie si un classeur reste libre ; sinon elle attend dans le catalogue.
    // Agrandie par le fichier au-delà de son classeur, elle cesse d'être suivie : ses cartes restent.
    const room = await binderRoom(request.user, result.series._id, { tracked: true }, unplaced);
    await setUserState(request.user._id, result.series, {
      tracked: room.ok, trackedAt: room.ok ? new Date() : null, ...(room.ok ? {} : { accueil: null }),
    });
    await refreshUserSeriesStats(request.user._id, result.seriesId);
    return { ...result, private: true, tracked: room.ok, ...(room.ok ? {} : { warning: binderLimitMessage(room) }) };
  }
