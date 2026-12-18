import { col } from './db.js';

/**
 * Identifiant d'une carte, écrit comme en bas des cartes Pokémon : code de la
 * série, langue, numéro imprimé — « DLR-fr-007/103 ». Toute série qui a un
 * code (à défaut son numéro de série), une langue et des numéros en reçoit.
 * L'application mobile le reconstitue à partir de ce que lit la caméra.
 */
export function identifierPrefix(series) {
  const code = String(series?.code || series?.setNumber || '').replace(/\s+/g, '').toUpperCase();
  const language = String(series?.language || '').replace(/\s+/g, '').toLowerCase();
  return code && language ? `${code}-${language}` : null;
}

export function cardIdentifier(series, number) {
  const prefix = identifierPrefix(series);
  const printed = String(number ?? '').replace(/\s+/g, '');
  return prefix && printed ? `${prefix}-${printed}` : null;
}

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
