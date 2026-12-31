import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { refreshUserSeriesStatsMany } from '../../series/services/userStats.js';
import { removeCopiesOfLine } from './copies.js';

/** Annule le lot entier (retire tous les exemplaires qu'il a apportés). */
export async function cancelBatch({ user, params }) {
  const userId = user._id;
  const batchId = oid(params.id, 'lot');
  const batch = await col.batches().findOne({ _id: batchId, userId });
  if (!batch) throw new HttpError(404, 'Lot introuvable');

  for (const line of batch.lines) await removeCopiesOfLine(userId, line.cardId, batchId, line._id);
  await col.batches().deleteOne({ _id: batchId, userId });
  await refreshUserSeriesStatsMany(userId, batch.lines.map((l) => l.seriesId));

  return { cancelled: true, lines: batch.lines.length };
}
