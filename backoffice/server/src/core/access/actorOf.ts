import type { Request } from 'express';
import { AppError } from '../errors/AppError.js';
import type { Actor } from './Actor.js';

/** Qui fait la requête. Toute route de module passe après l'authentification. */
export function actorOf(req: Request): Actor {
  if (!req.actor) throw new AppError(401, 'Connexion requise');
  return req.actor;
}
