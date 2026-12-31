import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { Reply } from '../../../core/http/Reply.js';
import { normalizeUsername } from '../../users/domain/username.js';
import { eraseAccount } from '../../users/services/eraseAccount.js';
import { verifyPassword } from '../domain/passwords.js';
import { sessionCookie } from '../domain/sessionCookie.js';
import { revokeUserSessions } from './sessions.js';

/**
 * Le collectionneur supprime son propre compte : `{ password, username }`.
 *
 * Le mot de passe, parce qu'un téléphone prêté reste connecté ; l'identifiant
 * retapé, parce que rien ne revient ensuite.
 */
export async function deleteMe({ user, body }) {
  const full = await col.users().findOne({ _id: user._id });
  if (!(await verifyPassword(String(body?.password ?? ''), full.passwordHash))) throw new HttpError(400, 'Mot de passe incorrect');
  if (normalizeUsername(body?.username) !== full.username) {
    throw new HttpError(400, `Pour confirmer, retapez votre identifiant : ${full.username}`);
  }

  // D'abord la porte : plus aucune requête de ce compte n'écrira pendant qu'on efface.
  await col.users().updateOne({ _id: full._id }, { $set: { status: 'deleting', updatedAt: new Date() } });
  await revokeUserSessions(full._id);
  await eraseAccount(full);
  return new Reply({ deleted: true }, { headers: { 'Set-Cookie': sessionCookie(null) } });
}
