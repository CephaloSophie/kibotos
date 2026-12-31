import { createHash, randomBytes } from 'node:crypto';
import { config } from '../../../core/config/config.js';
import { col } from '../../../core/database/collections.js';

/**
 * Sessions opaques, stockées en base.
 *
 * Le jeton (32 octets aléatoires) n'est jamais stocké : la base n'en garde que
 * l'empreinte SHA-256. Une fuite de la base ne donne donc accès à aucun
 * compte. Une session se révoque à l'instant (déconnexion, changement de mot
 * de passe, compte désactivé), ce qu'un JWT ne permet pas.
 *
 * Le même jeton sert au navigateur (cookie httpOnly) et à une future
 * application mobile (`Authorization: Bearer`).
 */
export const hashToken = (token) => createHash('sha256').update(String(token)).digest('hex');

/* Cache court par processus : évite deux lectures en base par requête. */
const CACHE_MS = 15_000;
const CACHE_MAX = 5000;
const cache = new Map();

function remember(tokenHash, value) {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(tokenHash, { at: Date.now(), ...value });
}

export function forgetUser(userId) {
  const id = String(userId);
  for (const [key, entry] of cache) if (String(entry.user?._id) === id) cache.delete(key);
}

const TOUCH_EVERY_MS = 5 * 60_000;

export async function createSession(user, { client = 'web', userAgent = '', ip = null } = {}) {
  const token = randomBytes(32).toString('base64url');
  const now = new Date();
  const doc = {
    tokenHash: hashToken(token),
    userId: user._id,
    client: ['web', 'mobile', 'api'].includes(client) ? client : 'web',
    userAgent: String(userAgent ?? '').slice(0, 300),
    ip,
    createdAt: now,
    lastSeenAt: now,
    expiresAt: new Date(now.getTime() + config.sessionDays() * 86_400_000),
  };
  const { insertedId } = await col.sessions().insertOne(doc);
  return { token, session: { ...doc, _id: insertedId } };
}

/**
 * Session et compte correspondant à un jeton, ou null. Une session expirée,
 * ou un compte désactivé, ne donne rien.
 */
export async function resolveToken(token) {
  if (!token || typeof token !== 'string' || token.length > 200) return null;
  const tokenHash = hashToken(token);

  const hit = cache.get(tokenHash);
  if (hit && Date.now() - hit.at < CACHE_MS) {
    return hit.session.expiresAt > new Date() ? { session: hit.session, user: hit.user } : null;
  }

  const session = await col.sessions().findOne({ tokenHash });
  if (!session || session.expiresAt <= new Date()) {
    cache.delete(tokenHash);
    return null;
  }
  const user = await col.users().findOne({ _id: session.userId }, { projection: { passwordHash: 0 } });
  if (!user || user.status !== 'active') {
    cache.delete(tokenHash);
    return null;
  }

  // Session glissante : chaque usage la prolonge, sans écrire à chaque requête.
  if (Date.now() - session.lastSeenAt.getTime() > TOUCH_EVERY_MS) {
    const now = new Date();
    session.lastSeenAt = now;
    session.expiresAt = new Date(now.getTime() + config.sessionDays() * 86_400_000);
    await col.sessions().updateOne(
      { _id: session._id },
      { $set: { lastSeenAt: session.lastSeenAt, expiresAt: session.expiresAt } },
    );
  }

  remember(tokenHash, { session, user });
  return { session, user };
}

export async function revokeSession(sessionId, userId) {
  const filter = { _id: sessionId };
  if (userId) filter.userId = userId;
  const session = await col.sessions().findOneAndDelete(filter);
  if (session) cache.delete(session.tokenHash);
  return !!session;
}

/** Révoque toutes les sessions d'un compte, sauf éventuellement la courante. */
export async function revokeUserSessions(userId, { except = null } = {}) {
  const filter = { userId };
  if (except) filter._id = { $ne: except };
  const { deletedCount } = await col.sessions().deleteMany(filter);
  forgetUser(userId);
  return deletedCount;
}
