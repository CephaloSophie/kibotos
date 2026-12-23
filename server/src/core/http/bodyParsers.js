import express from 'express';
import { HttpError } from './HttpError.js';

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
