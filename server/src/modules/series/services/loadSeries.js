import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { canSeeSeries } from '../domain/visibility.js';

export async function loadVisibleSeries(id, user, options = {}) {
  const series = await col.series().findOne({ _id: oid(id, 'série') }, options);
  if (!canSeeSeries(series, user)) throw new HttpError(404, 'Série introuvable');
  return series;
}

/** Série privée du collectionneur : la seule qu'il puisse modifier ou supprimer. */
export async function loadOwnSeries(id, user) {
  const series = await col.series().findOne({ _id: oid(id, 'série') });
  if (!canSeeSeries(series, user)) throw new HttpError(404, 'Série introuvable');
  if (String(series.ownerId ?? '') !== String(user._id)) {
    throw new HttpError(403, 'Cette série appartient au catalogue : seule l\'administration la modifie');
  }
  return series;
}
