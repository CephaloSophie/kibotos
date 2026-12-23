import { col } from '../../../core/database/collections.js';
import { Reply } from '../../../core/http/Reply.js';
import { publicUser } from '../../users/domain/publicUser.js';
import { sessionCookie } from '../domain/sessionCookie.js';
import { createSession } from './sessions.js';

/** Ouvre une session sur cet appareil et rend le compte, avec son cookie ou son jeton. */
export async function openSession(user, { kind, userAgent, ip }) {
  const { token } = await createSession(user, { client: kind, userAgent, ip });
  await col.users().updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
  return kind === 'mobile'
    ? new Reply({ user: publicUser(user), token })
    : new Reply({ user: publicUser(user) }, { headers: { 'Set-Cookie': sessionCookie(token) } });
}
