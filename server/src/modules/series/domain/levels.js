import { percent1, round2 } from '../../../core/numbers.js';

/**
 * Nombre maximum de fois qu'une même série peut être refaite. Borne les
 * boucles de niveaux, côté serveur comme côté affichage.
 */
export const MAX_LEVELS = 20;

/** Niveau demandé, ramené dans les bornes (1 par défaut). */
export function parseLevel(value) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return 1;
  return Math.min(MAX_LEVELS, Math.max(1, n));
}

/**
 * Déduit les niveaux d'une série de l'histogramme des quantités.
 *
 * Un niveau N regroupe les cartes détenues au moins N fois : c'est exactement
 * « la série faite une Nᵉ fois ». Les exemplaires remplissent donc les niveaux
 * dans l'ordre — le premier exemplaire d'une carte va au niveau 1, le deuxième
 * au niveau 2 — sans qu'aucune affectation ne soit stockée. Les cartes déjà
 * saisies alimentent les niveaux sans migration.
 *
 * @param {{q:number, cards:number, value:number}[]} histogram
 * @param {number} total  nombre de cartes au catalogue de la série
 */
export function buildLevels(histogram, total) {
  const rows = (histogram ?? []).filter((h) => Number.isFinite(h?.q) && h.q > 0);
  const maxQ = rows.reduce((m, h) => Math.max(m, h.q), 0);
  const top = Math.max(1, Math.min(maxQ, MAX_LEVELS));
  const levels = [];

  for (let level = 1; level <= top; level += 1) {
    let owned = 0;
    let value = 0;
    for (const h of rows) {
      if (h.q >= level) {
        owned += h.cards;
        value += h.value ?? 0;
      }
    }
    levels.push({
      level,
      owned,
      missing: Math.max(0, total - owned),
      completion: percent1(owned, total),
      valueEur: round2(value),
    });
  }

  return levels;
}
