/** Entier borné, avec valeur par défaut. */
export function clampInt(value, min, max, fallback) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** Un montant, au centime ; rien vaut 0. */
export const round2 = (value) => Math.round((value ?? 0) * 100) / 100;

/** `part` sur `total` en pour cent, à une décimale ; 0 quand il n'y a rien à atteindre. */
export const percent1 = (part, total) => (total ? Math.round((part / total) * 1000) / 10 : 0);
