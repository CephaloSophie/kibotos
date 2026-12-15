/**
 * Petit cache mémoire pour les agrégats du tableau de bord.
 *
 * Ces calculs balaient toute la collection ; sur un gros catalogue, les
 * recalculer à chaque navigation coûte cher pour un résultat identique.
 * Toute écriture vide le cache, donc l'affichage reste juste.
 */
const store = new Map();
const TTL_MS = 20_000;

export async function cached(key, fn) {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  const value = await fn();
  store.set(key, { at: Date.now(), value });
  return value;
}

export function invalidateStats() {
  store.clear();
}
