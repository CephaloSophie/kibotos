import { col } from '../../../core/database/collections.js';
import { seriesMirror, USER_SERIES_DEFAULTS } from '../domain/userSeries.js';

/** Écrit un réglage de série propre au collectionneur (suivi, surnom, niveaux…). */
export async function setUserState(userId, series, set) {
  const now = new Date();
  const fields = Object.keys(set);
  const defaults = Object.fromEntries(
    Object.entries(USER_SERIES_DEFAULTS).filter(([k]) => !fields.includes(k)),
  );
  return col.userSeries().findOneAndUpdate(
    { userId, seriesId: series._id },
    {
      $set: { ...set, ...seriesMirror(series), updatedAt: now },
      $setOnInsert: { ...defaults, createdAt: now },
    },
    { upsert: true, returnDocument: 'after' },
  );
}
