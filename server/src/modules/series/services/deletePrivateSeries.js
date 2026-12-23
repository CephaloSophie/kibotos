import { rm } from 'node:fs/promises';
import path from 'node:path';
import { invalidateStats } from '../../../core/cache/statsCache.js';
import { col } from '../../../core/database/collections.js';
import { absoluteImagePath, STORAGE_DIR } from '../../media/services/imageStorage.js';
import { loadOwnSeries } from './loadSeries.js';

/**
 * Supprime une série privée, ses cartes, et ce que vous en possédiez. Les
 * séries du catalogue ne se suppriment pas ici : on cesse de les suivre.
 */
export async function deletePrivateSeries({ user, params }) {
  const series = await loadOwnSeries(params.id, user);
  const _id = series._id;

  await col.items().deleteMany({ userId: user._id, seriesId: _id });
  await col.cards().deleteMany({ seriesId: _id });
  await col.userSeries().deleteMany({ seriesId: _id });
  await col.series().deleteOne({ _id, ownerId: user._id });

  const dir = absoluteImagePath(`${series.imageBaseDir}/x`);
  if (dir && dir.startsWith(STORAGE_DIR + path.sep)) {
    await rm(path.dirname(dir), { recursive: true, force: true });
  }
  invalidateStats(user._id);
  return { deleted: true, series: series.name };
}
