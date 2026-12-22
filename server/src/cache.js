/**
 * Petit cache mémoire pour les agrégats des tableaux de bord.
 *
 * Ces calculs balaient la collection d'un collectionneur ; les recalculer à
 * chaque navigation coûte cher pour un résultat identique. **Chaque clé
 * commence par le collectionneur** (`u:<id>:…`) : un compte ne lit jamais le
 * cache d'un autre, et ses écritures ne vident que le sien.
 */
const store = new Map();
const TTL_MS = 20_000;
const MAX_ENTRIES = 10_000;

export const userKey = (userId, ...parts) => `u:${userId}:${parts.map((p) => p ?? '').join(':')}`;

export async function cached(key, fn) {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  const value = await fn();
  if (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value);
  store.set(key, { at: Date.now(), value });
  return value;
}

/** Vide le cache de plusieurs collectionneurs, en un seul parcours. */
export function invalidateStatsOf(userIds) {
  const ids = new Set([...userIds].map(String));
  for (const key of store.keys()) if (ids.has(key.slice(2, key.indexOf(':', 2)))) store.delete(key);
}

/** Vide le cache d'un collectionneur, ou tout le cache sans argument. */
export function invalidateStats(userId) {
  if (userId === undefined || userId === null) {
    store.clear();
    return;
  }
  const prefix = `u:${userId}:`;
  for (const key of store.keys()) if (key.startsWith(prefix)) store.delete(key);
}
