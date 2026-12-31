import { HttpError } from './HttpError.js';

/**
 * Limiteur en mémoire, par clé (adresse IP, identifiant…), sur fenêtre
 * glissante. Suffisant pour un processus ; à plusieurs instances, il faudra
 * un compteur partagé (Redis ou Mongo).
 */
export function rateLimiter({ windowMs, max, key, message }) {
  const hits = new Map();

  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [k, list] of hits) {
      const fresh = list.filter((t) => now - t < windowMs);
      if (fresh.length) hits.set(k, fresh); else hits.delete(k);
    }
  }, Math.min(windowMs, 60_000));
  sweep.unref();

  const middleware = (req, res, next) => {
    const k = key(req);
    const now = Date.now();
    const list = (hits.get(k) ?? []).filter((t) => now - t < windowMs);
    if (list.length >= max) {
      const retry = Math.ceil((windowMs - (now - list[0])) / 1000);
      res.setHeader('Retry-After', String(retry));
      return next(new HttpError(429, message ?? 'Trop de tentatives, réessayez plus tard'));
    }
    list.push(now);
    hits.set(k, list);
    return next();
  };
  /** Efface le compteur d'une clé (connexion réussie). */
  middleware.reset = (req) => hits.delete(key(req));
  return middleware;
}
