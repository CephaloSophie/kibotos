import express from 'express';
import { HttpError } from './lib.js';

/**
 * En-têtes de sécurité, sans dépendance.
 *
 * La politique de contenu n'autorise que l'application elle-même : c'est la
 * règle « aucun lien externe » du projet, appliquée par le navigateur.
 */
export function securityHeaders(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self'",
    // Les styles en ligne viennent de React (attribut style) : nécessaires.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '));
  next();
}

/**
 * Les pages de l'application mobile lisent les cartes à la caméra : la caméra
 * pour la page elle-même seulement, et WebAssembly pour le moteur de lecture
 * (Tesseract), servi par Kibôtos comme le reste. Tout le reste est inchangé.
 */
export function mobilePageHeaders(_req, res, next) {
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(), payment=()');
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "worker-src 'self'",
    "media-src 'self' blob: mediastream:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '));
  next();
}

/**
 * CORS pour l'application mobile native, qui vit sur une autre origine que le
 * serveur. Sans `Allow-Credentials` : le navigateur n'y joint jamais le
 * cookie de session, seul le jeton `Authorization` passe. Une page tierce ne
 * peut donc rien faire au nom d'un collectionneur connecté sur le web.
 */
export function appCors(allowed) {
  return (req, res, next) => {
    const origin = req.headers.origin;
    if (!origin || !allowed().includes(origin)) return next();
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    if (req.method !== 'OPTIONS') return next();
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Kibotos-Category, X-Kibotos-Client');
    res.setHeader('Access-Control-Max-Age', '600');
    return res.status(204).end();
  };
}

/** Visuels lisibles depuis l'application native, qui n'est pas sur la même origine. */
export function crossOriginResource(_req, res, next) {
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
}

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

/*
 * Corps JSON : 2 Mo par défaut. Seuls les imports (séries avec visuels en
 * base64, collections, classeurs) et l'envoi d'un visuel ont droit à plus.
 */
const BIG_BODY = [
  /\/import$/,
  /\/series\/[a-f\d]{24}\/cards$/i,
  /\/cards\/[a-f\d]{24}$/i,
  /\/cards\/[a-f\d]{24}\/image$/i,
];

const smallJson = express.json({ limit: '2mb' });
const bigJson = express.json({ limit: '400mb' });
const smallForm = express.urlencoded({ extended: true, limit: '2mb' });
const bigForm = express.urlencoded({ extended: true, limit: '400mb' });

/**
 * À placer après l'authentification : un corps de 400 Mo ne se lit pas pour
 * un visiteur sans session, qui bloquerait le serveur à volonté.
 */
export function bodyParsers(req, res, next) {
  const big = BIG_BODY.some((rx) => rx.test(req.path));
  if (big && !req.user) return next(new HttpError(401, 'Connexion requise'));
  return (big ? bigJson : smallJson)(req, res, (err) => {
    if (err) return next(err);
    return (big ? bigForm : smallForm)(req, res, next);
  });
}
