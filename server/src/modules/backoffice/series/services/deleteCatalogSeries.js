import { rm } from 'node:fs/promises';
import path from 'node:path';
import { col } from '../../../../core/database/collections.js';
import { HttpError } from '../../../../core/http/HttpError.js';
import { actorOf, audit } from '../../../audit/services/audit.js';
import { absoluteImagePath, PUBLIC_DIR } from '../../../media/services/imageStorage.js';
import { rightsOn } from '../domain/seriesRights.js';
import { loadSeries } from './loadCatalogSeries.js';

export async function deleteCatalogSeries({ user, params }) {
  const series = await loadSeries(params.id);
  if (!rightsOn(user, series).delete) throw new HttpError(403, 'Vous ne pouvez pas supprimer cette série');
  const collectors = await col.items().countDocuments({ seriesId: series._id });
  if (collectors) {
    throw new HttpError(409, `Des collectionneurs possèdent ${collectors} carte(s) de cette série : elle ne peut pas être supprimée`);
  }

  await col.cards().deleteMany({ seriesId: series._id });
  await col.userSeries().deleteMany({ seriesId: series._id });
  await col.reviews().updateMany(
    { type: 'series', targetId: series._id, status: 'pending' },
    { $set: { status: 'withdrawn', decidedAt: new Date(), decidedBy: actorOf(user) } },
  );
  await col.series().deleteOne({ _id: series._id });

  // Les visuels d'une série créée dans Kibôtos ont leur propre dossier.
  const dir = absoluteImagePath(`${series.imageBaseDir}/x`);
  const ownDir = path.join(PUBLIC_DIR, 'images', 's') + path.sep;
  if (dir && dir.startsWith(ownDir)) await rm(path.dirname(dir), { recursive: true, force: true });

  await audit(user, 'series.delete', { type: 'series', id: series._id, label: series.name }, {
    meta: { status: series.status, cards: series.totalCards },
  });
  return { deleted: true };
}
