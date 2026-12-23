import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';

/** Abandonne un pointage sans rien changer à la collection. */
export async function abandonSession({ user, params }) {
  const _id = oid(params.id, 'pointage');
  const session = await col.inventories().findOne({ _id, userId: user._id }, { projection: { status: 1 } });
  if (!session) throw new HttpError(404, 'Pointage introuvable');
  if (session.status !== 'open') throw new HttpError(400, 'Ce pointage est déjà clôturé');

  await col.inventories().updateOne({ _id, userId: user._id }, { $set: { status: 'abandoned', closedAt: new Date() } });
  return { abandoned: true };
}
