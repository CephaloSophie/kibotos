import type { Request } from 'express';
import { AppError } from '../errors/AppError.js';

/** Identifiant Mongo lu dans l'adresse ; tout autre texte vaut « introuvable ». */
export function idParam(req: Request, name = 'id'): string {
  const value = req.params[name];
  if (!value || !/^[a-f\d]{24}$/i.test(value)) throw new AppError(404, 'Introuvable');
  return value.toLowerCase();
}
