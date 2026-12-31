import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { hashPassword, passwordProblem, verifyPassword } from '../domain/passwords.js';
import { revokeUserSessions } from './sessions.js';

/** Change le mot de passe ; les autres appareils sont déconnectés. */
export async function changePassword({ user, body, session }) {
  const current = String(body?.currentPassword ?? '');
  const next = String(body?.newPassword ?? '');
  const full = await col.users().findOne({ _id: user._id });
  if (!(await verifyPassword(current, full.passwordHash))) throw new HttpError(400, 'Mot de passe actuel incorrect');
  const problem = passwordProblem(next, full.username);
  if (problem) throw new HttpError(400, problem);

  const now = new Date();
  await col.users().updateOne(
    { _id: full._id },
    { $set: { passwordHash: await hashPassword(next), passwordChangedAt: now, updatedAt: now } },
  );
  const revoked = await revokeUserSessions(full._id, { except: session?._id });
  return { ok: true, revokedSessions: revoked };
}
