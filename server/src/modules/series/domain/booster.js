import { HttpError } from '../../../core/http/HttpError.js';

/**
 * Le booster d'une série : combien de cartes un lot d'ajout peut contenir avant
 * validation, et si une carte saisie deux fois compte deux fois. Réglé par
 * l'administration (par le propriétaire pour une série privée) ; une série sans
 * réglage accepte BOOSTER_MAX cartes, répétitions non comptées.
 */
export const BOOSTER_MAX = 50;

export function boosterOf(series) {
  const b = series?.booster;
  const size = Number.isInteger(b?.size) && b.size >= 1 && b.size <= BOOSTER_MAX ? b.size : BOOSTER_MAX;
  return { size, countRepeats: b?.countRepeats === true, custom: !!b };
}

/** { size, countRepeats } ; null revient au réglage par défaut. */
export function parseBooster(raw) {
  if (raw === null) return null;
  if (typeof raw !== 'object' || Array.isArray(raw)) throw new HttpError(400, '« booster » doit être { size, countRepeats }');
  const size = Number(raw.size);
  if (!Number.isInteger(size) || size < 1 || size > BOOSTER_MAX) {
    throw new HttpError(400, `Le booster doit compter de 1 à ${BOOSTER_MAX} cartes`);
  }
  return { size, countRepeats: raw.countRepeats === true };
}

/**
 * Ce qu'un lot pèse pour un booster : ses cartes différentes, ou tous ses
 * exemplaires si les répétitions comptent. `lines` = [{ cardId, quantity }].
 */
export function boosterLoad(lines, countRepeats) {
  if (countRepeats) return lines.reduce((sum, l) => sum + l.quantity, 0);
  return new Set(lines.map((l) => String(l.cardId))).size;
}
