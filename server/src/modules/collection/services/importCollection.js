import { HttpError } from '../../../core/http/HttpError.js';
import { importCollectionPayload } from './importCollectionPayload.js';

const MODES = ['merge', 'replace', 'set'];

/**
 * Recharge une collection exportée.
 * body : { payload, mode: 'merge' | 'replace' | 'set' }
 *
 * Le format est contrôlé avant toute écriture : un fichier non conforme est
 * refusé en entier, avec le détail des problèmes, et la collection reste
 * intacte.
 */
export async function importCollection({ user, scope, body }) {
  const mode = MODES.includes(body?.mode) ? body.mode : 'merge';
  try {
    return await importCollectionPayload(body?.payload ?? body, { user, mode, categoryId: scope.categoryId });
  } catch (err) {
    throw new HttpError(400, err.message, err.details ? { details: err.details } : {});
  }
}
