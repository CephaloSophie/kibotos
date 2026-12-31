import { col } from '../../../../core/database/collections.js';
import { HttpError } from '../../../../core/http/HttpError.js';
import { audit } from '../../../audit/services/audit.js';
import { hashPassword, passwordProblem } from '../../../auth/domain/passwords.js';
import { revokeUserSessions } from '../../../auth/services/sessions.js';
import { loadPlayer } from './loadPlayer.js';

/** Nouveau mot de passe, fixé par l'équipe ; le compte est déconnecté partout. */
export async function setPlayerPassword({ user: requestUser, params, body }) {
  const user = await loadPlayer(params.id);
  const problem = passwordProblem(body?.password, user.username);
  if (problem) throw new HttpError(400, problem);
  const now = new Date();
  await col.users().updateOne({ _id: user._id }, {
    $set: { passwordHash: await hashPassword(body.password), passwordChangedAt: now, updatedAt: now },
  });
  await revokeUserSessions(user._id);
  await audit(requestUser, 'user.password', { type: 'user', id: user._id, label: user.username });
  return { ok: true };
}
