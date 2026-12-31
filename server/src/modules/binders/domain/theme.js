import { HttpError } from '../../../core/http/HttpError.js';
import { isCoverTheme } from './covers.js';

/** Couleur de catalogue : une clé connue ou une couleur libre (`#c0392b`), ou null pour revenir à la couleur par défaut. */
export function parseTheme(raw) {
  if (raw === null || raw === '') return null;
  const key = String(raw).trim().toLowerCase();
  if (!isCoverTheme(key)) {
    throw new HttpError(400, `Couleur de catalogue inconnue « ${key.slice(0, 30)} »`);
  }
  return key;
}
