import type { RequestHandler } from 'express';
import { AppError } from '../errors/AppError.js';
import type { Permission } from './Permission.js';
import { can } from './permissions.js';

export const requirePermission = (permission: Permission): RequestHandler => (req, _res, next) => {
  if (!req.actor) { next(new AppError(401, 'Connexion requise')); return; }
  next(can(req.actor.role, permission) ? undefined : new AppError(403, 'Votre rôle ne permet pas cette action'));
};
