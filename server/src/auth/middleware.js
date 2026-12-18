import { ObjectId } from 'mongodb';
import { config } from '../config.js';
import { HttpError } from '../lib.js';
import { can, rank } from './roles.js';
import { resolveToken } from './sessions.js';

/** Lit un cookie sans dépendance : `a=1; b=2`. */
export function readCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === name) {
      try { return decodeURIComponent(part.slice(eq + 1).trim()); } catch { return null; }
    }
  }
  return null;
}

export function sessionCookie(token, { maxAgeSeconds } = {}) {
  const parts = [
    `${config.cookieName()}=${token ? encodeURIComponent(token) : ''}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${token ? maxAgeSeconds ?? config.sessionDays() * 86_400 : 0}`,
  ];
  if (config.cookieSecure()) parts.push('Secure');
  return parts.join('; ');
}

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

export function requireAuth(req, _res, next) {
  if (!req.user) return next(new HttpError(401, 'Connexion requise'));
  return next();
}

export const requirePermission = (permission) => (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'Connexion requise'));
  if (!can(req.user, permission)) return next(new HttpError(403, 'Droits insuffisants pour cette action'));
  return next();
};

export const requireRole = (role) => (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'Connexion requise'));
  if (rank(req.user.role) < rank(role)) return next(new HttpError(403, 'Droits insuffisants pour cette action'));
  return next();
};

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

/**
 * Périmètre de la requête : le collectionneur, et la catégorie active.
 *
 * La catégorie arrive par l'en-tête `X-Kibotos-Category` (posé une fois pour
 * toutes par le client) ou `?category=`. `all` ou rien : toutes catégories.
 */
export function scope(req, _res, next) {
  const raw = req.headers['x-kibotos-category'] ?? req.query.category;
  const value = Array.isArray(raw) ? raw[0] : raw;
  const categoryId = typeof value === 'string' && /^[a-f\d]{24}$/i.test(value) ? new ObjectId(value) : null;
  req.scope = { userId: req.user?._id ?? null, categoryId };
  next();
}
