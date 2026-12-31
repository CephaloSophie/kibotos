import { config } from '../../../core/config/config.js';
import { rateLimiter } from '../../../core/http/rateLimiter.js';
import { normalizeUsername } from '../../users/domain/username.js';
import { clientIp } from '../domain/clientOf.js';

/*
 * Tentatives de connexion : par adresse ET par identifiant visé. Une attaque
 * répartie sur plusieurs adresses contre un même compte est freinée aussi.
 */
export const loginLimiter = rateLimiter({
  windowMs: config.loginWindowMs(),
  max: config.loginMaxAttempts(),
  key: (req) => `${clientIp(req)}|${normalizeUsername(req.body?.username)}`,
  message: 'Trop de tentatives de connexion. Patientez quelques minutes avant de réessayer.',
});

/* Une session ouverte sur un appareil emprunté ne doit pas servir à deviner le mot de passe. */
export const passwordLimiter = rateLimiter({
  windowMs: config.loginWindowMs(),
  max: config.loginMaxAttempts(),
  key: (req) => String(req.user._id),
  message: 'Trop d\'essais de mot de passe. Patientez quelques minutes avant de réessayer.',
});

export const signupLimiter = rateLimiter({
  windowMs: 60 * 60_000,
  max: 10,
  key: (req) => clientIp(req),
  message: 'Trop de créations de compte depuis cette adresse. Réessayez plus tard.',
});
