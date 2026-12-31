import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { cardSnapshot } from '../../cards/domain/cardSnapshot.js';
import { refreshUserSeriesStatsMany } from '../../series/services/userStats.js';
import { checkBoosters } from './checkBoosters.js';
import { addCopies, loadCard, removeCopiesOfLine, toDate } from './copies.js';
import { linesValue } from '../domain/batchValue.js';

/** Corrige une ligne : quantité, date, note, ou remplacement de carte. */
export async function updateBatchLine({ user, params, body }) {
  const userId = user._id;
  const batchId = oid(params.id, 'lot');
  const lineId = oid(params.lineId, 'ligne');
  const batch = await col.batches().findOne({ _id: batchId, userId });
  if (!batch) throw new HttpError(404, 'Lot introuvable');
  const line = batch.lines.find((l) => String(l._id) === String(lineId));
  if (!line) throw new HttpError(404, 'Ligne introuvable');

  const replacing = body.cardId && String(body.cardId) !== String(line.cardId);
  const card = replacing ? await loadCard(body.cardId, user) : await loadCard(line.cardId, user);
  const quantity = body.quantity !== undefined
    ? Math.max(1, Math.min(99, Number(body.quantity) || 1))
    : line.quantity;
  const acquiredAt = body.acquiredAt !== undefined ? toDate(body.acquiredAt) : line.acquiredAt;
  const note = body.note !== undefined ? (body.note ?? null) : line.note;

  const asPlanned = (l) => ({ card: { _id: l.cardId, seriesId: l.seriesId }, quantity: l.quantity });
  await checkBoosters(
    batch.lines.map((l) => (String(l._id) === String(lineId) ? { card, quantity } : asPlanned(l))),
    batch.lines.map(asPlanned),
  );

  // On défait la contribution d'origine, puis on réapplique la version corrigée.
  const undone = await removeCopiesOfLine(userId, line.cardId, batchId, lineId);
  const { previousQuantity } = await addCopies(userId, card, quantity, {
    acquiredAt, note, batchId, lineId, versions: replacing ? [] : undone.map((c) => c.version),
  });

  const nextLine = {
    ...line,
    cardId: card._id,
    seriesId: card.seriesId,
    quantity,
    acquiredAt,
    note,
    previousQuantity,
    wasNew: previousQuantity === 0,
    card: cardSnapshot(card),
    editedAt: new Date(),
  };

  const lines = batch.lines.map((l) => (String(l._id) === String(lineId) ? nextLine : l));
  await col.batches().updateOne({ _id: batchId, userId }, {
    $set: {
      lines,
      'totals.copies': lines.reduce((s, l) => s + l.quantity, 0),
      'totals.valueEur': linesValue(lines),
      updatedAt: new Date(),
    },
  });

  await refreshUserSeriesStatsMany(userId, [line.seriesId, card.seriesId]);
  return { ...batch, lines };
}
