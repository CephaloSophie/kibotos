import type { RequestHandler } from 'express';
import { AppError } from '../errors/AppError.js';

const READS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Une écriture doit venir du back-office lui-même, en plus du cookie `SameSite=Strict`. */
export const csrfGuard: RequestHandler = (req, _res, next) => {
  if (READS.has(req.method)) { next(); return; }
  const site = req.headers['sec-fetch-site'];
  if (site) {
    next(site === 'same-origin' || site === 'none' ? undefined : new AppError(403, 'Requête refusée : origine non autorisée'));
    return;
  }
  const { origin, host } = req.headers;
  const same = !origin || origin === `http://${host}` || origin === `https://${host}`;
  next(same ? undefined : new AppError(403, 'Requête refusée : origine non autorisée'));
};
