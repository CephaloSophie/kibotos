import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';

export async function getSession({ user, params }) {
  const session = await col.inventories().findOne({ _id: oid(params.id, 'pointage'), userId: user._id });
  if (!session) throw new HttpError(404, 'Pointage introuvable');
  return session;
}
