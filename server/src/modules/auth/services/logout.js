import { Reply } from '../../../core/http/Reply.js';
import { sessionCookie } from '../domain/sessionCookie.js';
import { revokeSession } from './sessions.js';

export async function logout({ session }) {
  if (session) await revokeSession(session._id);
  return new Reply({ ok: true }, { headers: { 'Set-Cookie': sessionCookie(null) } });
}
