import type { RequestHandler } from 'express';
import { AppError } from '../../../core/errors/AppError.js';

export const requireStaff: RequestHandler = (req, _res, next) => {
  next(req.staff ? undefined : new AppError(401, 'Connexion requise'));
};
