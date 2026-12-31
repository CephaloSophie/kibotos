import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';

/** Marque d'un coup toutes les lignes non pointées comme conformes. */
export async function confirmRest({ user, params }) {
  const _id = oid(params.id, 'pointage');
  const session = await col.inventories().findOne({ _id, userId: user._id });
  if (!session) throw new HttpError(404, 'Pointage introuvable');
  if (session.status !== 'open') throw new HttpError(400, 'Ce pointage est clôturé');

  const lines = session.lines.map((l) => (l.counted === null || l.counted === undefined
    ? { ...l, counted: l.expected }
    : l));
  const countedCopies = lines.reduce((n, l) => n + (l.counted ?? 0), 0);

  await col.inventories().updateOne({ _id, userId: user._id }, { $set: { lines, countedCopies } });
  return { confirmed: lines.length, countedCopies };
}
