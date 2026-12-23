import { col } from '../../core/database/collections.js';
import { syncSeriesIdentifiers } from '../../modules/cards/services/syncSeriesIdentifiers.js';

/**
 * Conversion unique des cartes d'avant l'identifiant : une série dont une
 * carte n'a pas encore le champ est recalculée en entier. Sans effet la
 * seconde fois.
 */
export async function migrateIdentifiers() {
  const seriesIds = await col.cards().distinct('seriesId', { identifier: { $exists: false } });
  for (const id of seriesIds) await syncSeriesIdentifiers(id);
  return { series: seriesIds.length };
}
