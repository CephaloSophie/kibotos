import { HttpError } from '../../../core/http/HttpError.js';

export function requireAuth(req, _res, next) {
  if (!req.user) return next(new HttpError(401, 'Connexion requise'));
  return next();
}
