import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { refreshUserSeriesStats } from '../../series/services/userStats.js';
import { removeCopiesOfLine } from './copies.js';
import { linesValue } from '../domain/batchValue.js';

export async function removeBatchLine({ user, params }) {
  const userId = user._id;
  const batchId = oid(params.id, 'lot');
  const lineId = oid(params.lineId, 'ligne');
  const batch = await col.batches().findOne({ _id: batchId, userId });
  if (!batch) throw new HttpError(404, 'Lot introuvable');
  const line = batch.lines.find((l) => String(l._id) === String(lineId));
  if (!line) throw new HttpError(404, 'Ligne introuvable');

  await removeCopiesOfLine(userId, line.cardId, batchId, lineId);
  const lines = batch.lines.filter((l) => String(l._id) !== String(lineId));

  if (!lines.length) {
    await col.batches().deleteOne({ _id: batchId, userId });
  } else {
    await col.batches().updateOne({ _id: batchId, userId }, {
      $set: {
        lines,
        'totals.lines': lines.length,
        'totals.copies': lines.reduce((s, l) => s + l.quantity, 0),
        'totals.valueEur': linesValue(lines),
        updatedAt: new Date(),
      },
    });
  }

  await refreshUserSeriesStats(userId, line.seriesId);
  return { removed: true, remaining: lines.length };
}
