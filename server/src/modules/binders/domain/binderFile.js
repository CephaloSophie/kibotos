import { HttpError } from '../../../core/http/HttpError.js';

export const BINDER_FORMAT = 'kibotos-binder/1';

/** Contrôle strict : on refuse en bloc, avant toute écriture. */
export function validateBinder(payload) {
  const errors = [];
  if (!payload || typeof payload !== 'object') throw new HttpError(400, 'Fichier vide ou illisible');
  if (payload.format !== BINDER_FORMAT) {
    throw new HttpError(400, `Ce fichier n'est pas un classeur Kibôtos (« format »: « ${BINDER_FORMAT} » attendu)`);
  }
  const s = payload.series;
  if (!s || typeof s !== 'object') errors.push('« series » manquant');
  else if (!s.setNumber) errors.push('series.setNumber manquant');
  if (!Array.isArray(payload.cards)) errors.push('« cards » doit être une liste');
  else {
    if (payload.cards.length > 5000) errors.push('5000 cartes au plus');
    payload.cards.forEach((c, i) => {
      if (!c || (!c.ref && !Number.isInteger(c.index))) errors.push(`carte ${i + 1} : « ref » ou « index » requis`);
      const q = Number(c?.quantity);
      if (!Number.isInteger(q) || q < 1 || q > 999) errors.push(`carte ${i + 1} : quantité entière de 1 à 999 attendue`);
    });
  }
  if (errors.length) {
    const err = new HttpError(400, 'Classeur refusé : rien n\'a été écrit');
    err.details = errors;
    throw err;
  }
}
