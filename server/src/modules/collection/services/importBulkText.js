import { HttpError } from '../../../core/http/HttpError.js';
import { parseBulkText } from '../domain/bulkText.js';
import { importCollectionEntries } from './importCollectionEntries.js';

/**
 * Saisie rapide de cartes déjà possédées, une référence par ligne.
 * body : { text, setNumber?, mode? } — « 001 x5 », « 51/103 », « DLR-7 x2 »…
 */
export async function importBulkText({ user, scope, body }) {
  const entries = parseBulkText(body?.text);
  if (!entries.length) throw new HttpError(400, 'Aucune référence reconnue');
  if (entries.length > 2000) throw new HttpError(400, '2000 références maximum par envoi');
  const mode = ['merge', 'set'].includes(body?.mode) ? body.mode : 'merge';
  const setNumber = body?.setNumber ? String(body.setNumber) : null;
  return await importCollectionEntries(entries, {
    user: user,
    mode,
    categoryId: scope.categoryId,
    defaultSet: setNumber,
    batchNote: `Saisie rapide de ${entries.length} référence(s)`,
  });
}
