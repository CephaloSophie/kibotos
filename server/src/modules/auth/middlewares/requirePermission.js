import { HttpError } from '../../../core/http/HttpError.js';
import { can } from '../domain/roles.js';

export const requirePermission = (permission) => (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'Connexion requise'));
  if (!can(req.user, permission)) return next(new HttpError(403, 'Droits insuffisants pour cette action'));
  return next();
};
