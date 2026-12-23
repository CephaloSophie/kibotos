import { col } from '../../../core/database/collections.js';
import { identifierPrefix } from '../domain/cardIdentifier.js';

/** Recalcule l'identifiant de toutes les cartes d'une série, en une requête. */
export async function syncSeriesIdentifiers(seriesId) {
  const series = await col.series().findOne({ _id: seriesId }, { projection: { code: 1, setNumber: 1, language: 1 } });
  const prefix = series ? identifierPrefix(series) : null;
  const printed = {
    $replaceAll: { input: { $toString: { $ifNull: ['$number', ''] } }, find: ' ', replacement: '' },
  };
  await col.cards().updateMany({ seriesId }, [{
    $set: {
      identifier: prefix
        ? { $cond: [{ $gt: [{ $strLenCP: printed }, 0] }, { $concat: [`${prefix}-`, printed] }, null] }
        : null,
    },
  }]);
}
