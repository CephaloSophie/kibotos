import { config } from '../../../core/config/config.js';
import { HttpError } from '../../../core/http/HttpError.js';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Protection CSRF des écritures authentifiées par cookie.
 *
 * Le cookie est déjà `SameSite=Lax` ; on vérifie en plus que la requête vient
 * bien de l'application : `Sec-Fetch-Site` quand le navigateur l'envoie, sinon
 * l'en-tête `Origin`. Un jeton Bearer, lui, ne part jamais tout seul : il
 * n'a pas besoin de cette vérification.
 */
export function csrfGuard(req, _res, next) {
  if (SAFE.has(req.method) || req.authVia !== 'cookie') return next();

  const site = req.headers['sec-fetch-site'];
  if (site) {
    if (site === 'same-origin' || site === 'none') return next();
    return next(new HttpError(403, 'Requête refusée : origine non autorisée'));
  }

  const origin = req.headers.origin;
  if (!origin) return next();
  const host = req.headers.host;
  const allowed = config.allowedOrigins();
  if (allowed.includes(origin) || origin === `http://${host}` || origin === `https://${host}`) return next();
  return next(new HttpError(403, 'Requête refusée : origine non autorisée'));
}
