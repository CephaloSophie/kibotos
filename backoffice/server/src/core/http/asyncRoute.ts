import type { NextFunction, Request, RequestHandler, Response } from 'express';

/** Une erreur dans une route asynchrone rejoint le gestionnaire d'erreurs. */
export const asyncRoute = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => { fn(req, res, next).catch(next); };
