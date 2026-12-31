import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { normalizeUsername } from '../../users/domain/username.js';
import { hashPassword, needsRehash, verifyDecoy, verifyPassword } from '../domain/passwords.js';
import { openSession } from './openSession.js';

export async function login({ body, client }) {
  const username = normalizeUsername(body?.username);
  const password = String(body?.password ?? '');
  if (!username || !password) throw new HttpError(400, 'Identifiant et mot de passe requis');

  const user = await col.users().findOne({ username });
  const ok = user ? await verifyPassword(password, user.passwordHash) : await verifyDecoy(password);
  // Un seul message pour les deux cas : on ne dit pas quels comptes existent.
  if (!ok) throw new HttpError(401, 'Identifiant ou mot de passe incorrect');
  if (user.status !== 'active') throw new HttpError(403, 'Ce compte est désactivé. Contactez un administrateur.');

  if (needsRehash(user.passwordHash)) {
    await col.users().updateOne({ _id: user._id }, { $set: { passwordHash: await hashPassword(password) } });
  }
  return openSession(user, client);
}
