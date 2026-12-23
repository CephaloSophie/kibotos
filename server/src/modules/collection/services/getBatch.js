import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';

export async function getBatch({ user, params }) {
  const batch = await col.batches().findOne({ _id: oid(params.id, 'lot'), userId: user._id });
  if (!batch) throw new HttpError(404, 'Lot introuvable');

  const items = await col.items()
    .find({ userId: user._id, cardId: { $in: batch.lines.map((l) => l.cardId) } })
    .project({ cardId: 1, quantity: 1 })
    .toArray();
  const byCard = new Map(items.map((i) => [String(i.cardId), i.quantity]));

  return {
    ...batch,
    lines: batch.lines.map((l) => ({ ...l, currentQuantity: byCard.get(String(l.cardId)) ?? 0 })),
  };
}
