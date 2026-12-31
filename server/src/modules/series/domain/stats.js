import { percent1, round2 } from '../../../core/numbers.js';
import { buildLevels } from './levels.js';

/**
 * Met en forme les compteurs d'une série ou de la collection entière.
 *
 * Vocabulaire, volontairement sans ambiguïté — les deux égalités ci-dessous
 * sont vraies partout dans l'application :
 *
 *   ownedQty      = singles + duplicatedCopies
 *   ownedDistinct = singles + duplicatedCards
 *
 * - `ownedDistinct`    : cartes différentes possédées (sert à la progression)
 * - `ownedQty`         : exemplaires détenus, doublons compris
 * - `singles`          : cartes détenues en un seul exemplaire
 * - `duplicatedCards`  : cartes détenues en deux exemplaires ou plus
 * - `duplicatedCopies` : exemplaires de ces cartes, tous comptés
 *                        (une carte en 2 exemplaires en apporte 2, pas 1)
 * - `extraCopies`      : exemplaires au-delà du premier, donnée secondaire
 * - `levels`           : une entrée par fois où la série peut être faite
 *                        (niveau N = les cartes détenues au moins N fois)
 * - `goals`            : progression par objectif — set principal, master set,
 *                        master ultra set (goalProgress.js)
 */
export function buildStats(raw) {
  const total = raw.total ?? 0;
  const ownedDistinct = raw.ownedDistinct ?? 0;
  const levels = buildLevels(raw.histogram ?? [], total);

  return {
    ownedDistinct,
    levels,
    maxCopies: levels.length,
    ownedQty: raw.ownedQty ?? 0,
    singles: raw.singles ?? 0,
    duplicatedCards: raw.duplicatedCards ?? 0,
    duplicatedCopies: raw.duplicatedCopies ?? 0,
    extraCopies: raw.extraCopies ?? 0,
    missing: Math.max(0, total - ownedDistinct),
    completion: percent1(ownedDistinct, total),
    valueEur: round2(raw.valueEur),
    duplicatedValueEur: round2(raw.duplicatedValueEur),
    catalogValueEur: round2(raw.catalogValueEur),
    goals: raw.goals ?? {},
  };
}
