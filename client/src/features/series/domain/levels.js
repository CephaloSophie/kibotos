/**
 * Nombre maximum de fois qu'une même série peut être refaite (bornes serveur).
 */
export const MAX_LEVELS = 20;

/**
 * Surnom libre d'une série ou d'un de ses niveaux.
 *
 * Le vrai nom de la série est celui de l'import : il reste affiché partout et
 * n'est jamais modifiable. Le surnom vient en plus — un par série, et un par
 * niveau si vous faites la série plusieurs fois.
 */
export const nickname = (series, level = 1) => {
  if (!series) return null;
  const labels = series.runLabels ?? {};
  const own = labels[level] ?? labels[String(level)] ?? null;
  if (own) return own;
  return level === 1 ? series.alias ?? null : null;
};

/** « Série faite 2 fois » → libellé court d'un niveau. */
export const levelName = (level) => (level <= 1 ? '1ʳᵉ fois' : `${level}ᵉ fois`);

/** Compteurs du niveau demandé, calculés par le serveur depuis les quantités. */
export const levelStats = (series, level = 1) => {
  const levels = series?.stats?.levels ?? [];
  const hit = levels.find((l) => l.level === level);
  if (hit) return hit;
  const total = series?.totalCards ?? 0;
  return { level, owned: 0, missing: total, completion: 0, valueEur: 0 };
};

/** Combien de fois cette série est jouable d'après ce que vous détenez. */
export const levelsAvailable = (series) => {
  const declared = Math.max(1, series?.runs ?? 1);
  const held = series?.stats?.maxCopies ?? 1;
  return Math.min(MAX_LEVELS, Math.max(declared, held, 1));
};

/** Les numéros des fois d'une série : 1, 2, 3… */
export const levelsOf = (runs) => Array.from({ length: Math.max(runs, 1) }, (_, i) => i + 1);
