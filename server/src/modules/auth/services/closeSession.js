import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { revokeSession } from './sessions.js';

export async function closeSession({ user, params }) {
  const ok = await revokeSession(oid(params.id, 'session'), user._id);
  if (!ok) throw new HttpError(404, 'Session introuvable');
  return { revoked: true };
}
