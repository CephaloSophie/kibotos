import { config } from '../../../core/config/config.js';
import { readCookie } from '../domain/sessionCookie.js';
import { resolveToken } from '../services/sessions.js';

/**
 * Identifie l'appelant, sans rien exiger : `Authorization: Bearer <jeton>`
 * (application mobile, scripts) ou cookie de session (navigateur).
 * Pose `req.user`, `req.session` et `req.authVia`.
 */
export async function authenticate(req, _res, next) {
  try {
    const auth = req.headers.authorization;
    let token = null;
    if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
      token = auth.slice(7).trim();
      req.authVia = 'bearer';
    } else {
      token = readCookie(req, config.cookieName());
      if (token) req.authVia = 'cookie';
    }
    const found = token ? await resolveToken(token) : null;
    if (found) {
      req.user = found.user;
      req.session = found.session;
    } else {
      req.authVia = null;
    }
    next();
  } catch (err) {
    next(err);
  }
}
