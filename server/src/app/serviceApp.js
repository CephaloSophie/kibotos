import { createHash, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import express from 'express';
import { ObjectId } from 'mongodb';
import { config } from '../core/config/config.js';
import { HttpError } from '../core/http/HttpError.js';
import { apiErrors } from '../core/http/apiErrors.js';
import { bodyParsers } from '../core/http/bodyParsers.js';
import { serviceRoutes } from '../modules/backoffice/service.routes.js';
import { PUBLIC_DIR } from '../modules/media/services/imageStorage.js';

/**
 * Le canal de service : l'API que seul le back-office appelle.
 *
 * Une **écoute à part**, sur 127.0.0.1, jamais montée sous `/api` : Nginx
 * relaie tout le site vers le port public, il ne doit pas exister de chemin
 * qui y mène. Chaque appel porte la clé `KIBOTOS_SERVICE_KEY` et la personne
 * qui agit, telle que le back-office l'affirme ; Kibôtos revérifie ce que son
 * rôle permet. Qui détient la clé a donc tous les droits : elle ne sort pas
 * du serveur.
 */
export const SERVICE_KEY_MIN = 32;
const ACTOR_ROLES = ['editor', 'admin', 'superadmin'];
const digest = (value) => createHash('sha256').update(String(value)).digest();

function requireServiceKey(req, _res, next) {
  const expected = config.serviceKey();
  const given = req.headers['x-kibotos-service-key'];
  if (!expected || expected.length < SERVICE_KEY_MIN || typeof given !== 'string'
    || !timingSafeEqual(digest(given), digest(expected))) {
    return next(new HttpError(401, 'Clé de service refusée'));
  }
  return next();
}

/** `X-Kibotos-Actor` : { _id, username, displayName, role } en JSON base64url. */
function readActor(req, _res, next) {
  try {
    const raw = JSON.parse(Buffer.from(String(req.headers['x-kibotos-actor'] ?? ''), 'base64url').toString('utf8'));
    if (!ACTOR_ROLES.includes(raw.role) || typeof raw.username !== 'string' || !raw.username) throw new Error('rôle');
    if (typeof raw._id !== 'string' || !/^[a-f\d]{24}$/i.test(raw._id)) throw new Error('identifiant');
    req.user = {
      _id: new ObjectId(raw._id),
      username: raw.username.slice(0, 60),
      displayName: String(raw.displayName ?? raw.username).slice(0, 60),
      role: raw.role,
      status: 'active',
    };
    return next();
  } catch {
    return next(new HttpError(400, 'Auteur de l\'appel illisible'));
  }
}

export function createServiceApp() {
  const app = express();
  app.disable('x-powered-by');
  // Clé et auteur avant tout : un corps volumineux n'est lu que d'un appelant reconnu.
  app.use(requireServiceKey);
  app.use('/images', express.static(path.join(PUBLIC_DIR, 'images'), { fallthrough: false, maxAge: '30d' }));
  app.use('/service', readActor, bodyParsers, serviceRoutes);
  app.use((_req, _res, next) => next(new HttpError(404, 'Route inconnue')));
  app.use(apiErrors);
  return app;
}
