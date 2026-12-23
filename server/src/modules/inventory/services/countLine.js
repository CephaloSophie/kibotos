import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';

/** Saisie du comptage réel d'une ligne. */
export async function countLine({ user, params, body }) {
  const _id = oid(params.id, 'pointage');
  const lineId = oid(params.lineId, 'ligne');
  const session = await col.inventories().findOne({ _id, userId: user._id });
  if (!session) throw new HttpError(404, 'Pointage introuvable');
  if (session.status !== 'open') throw new HttpError(400, 'Ce pointage est clôturé');

  const raw = body?.counted;
  let counted = null;
  if (raw !== null && raw !== undefined && raw !== '') {
    counted = Number.parseInt(raw, 10);
    if (!Number.isInteger(counted) || counted < 0 || counted > 999) {
      throw new HttpError(400, 'Le comptage doit être un entier entre 0 et 999');
    }
  }

  const lines = session.lines.map((l) => (String(l._id) === String(lineId) ? { ...l, counted } : l));
  const countedCopies = lines.reduce((n, l) => n + (l.counted ?? 0), 0);

  await col.inventories().updateOne({ _id, userId: user._id }, { $set: { lines, countedCopies } });
  return { lineId, counted, countedCopies };
}
