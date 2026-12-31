import { HttpError } from './HttpError.js';

/**
 * Dernier maillon d'une application Express : toute erreur sort en JSON, en
 * français. Express reconnaît un gestionnaire d'erreurs à ses quatre paramètres.
 */
export function apiErrors(err, _req, res, _next) {
  let status = err.status ?? err.statusCode ?? (err.name === 'MulterError' ? 400 : 500);
  let message = err.message || 'Erreur interne';
  if (err.code === 11000) { status = 409; message = 'Cet élément existe déjà'; }
  if (err.type === 'entity.too.large') message = 'Contenu trop volumineux';
  if (err.type === 'entity.parse.failed') message = 'JSON illisible';
  if (status === 404 && !(err instanceof HttpError)) message = 'Introuvable';
  if (status >= 500) {
    console.error('[erreur]', err);
    message = 'Erreur interne';
  }
  const body = { error: message };
  if (err.needSeries) body.needSeries = true;
  if (err instanceof HttpError && typeof err.code === 'string') body.code = err.code;
  if (Array.isArray(err.details)) body.details = err.details.slice(0, 50);
  res.status(status).json(body);
}
