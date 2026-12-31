import { col } from '../../../core/database/collections.js';

/** Appareils connectés : pour voir où l'on est connecté, et couper une session. */
export async function listSessions({ user, session }) {
  const sessions = await col.sessions()
    .find({ userId: user._id }, { projection: { tokenHash: 0 } })
    .sort({ lastSeenAt: -1 })
    .limit(50)
    .toArray();
  return {
    data: sessions.map((s) => ({ ...s, current: String(s._id) === String(session?._id) })),
  };
}
