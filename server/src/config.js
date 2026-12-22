import { readFileSync } from 'node:fs';

/**
 * Réglages lus dans l'environnement.
 *
 * Tout est lu à l'appel, jamais au chargement : les imports ES sont évalués
 * avant que le point d'entrée n'ait chargé le .env.
 */
const env = (key, fallback) => {
  const v = process.env[key];
  return v === undefined || v === '' ? fallback : v;
};

const bool = (key, fallback) => {
  const v = env(key, null);
  if (v === null) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(v).toLowerCase());
};

/** Version de Kibôtos : le package.json racine, seule source (npm run version:set). */
export const VERSION = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version;

export const config = {
  /** Durée de vie d'une session, prolongée à chaque usage (glissante). */
  sessionDays: () => Math.max(1, Number(env('KIBOTOS_SESSION_DAYS', 30)) || 30),
  cookieName: () => env('KIBOTOS_COOKIE', 'kibotos_session'),
  /** Cookie « Secure » : à activer derrière HTTPS. */
  cookieSecure: () => bool('KIBOTOS_COOKIE_SECURE', false),

  /** Inscription libre des collectionneurs (`open`) ou comptes créés par un super admin (`closed`). */
  signupOpen: () => env('KIBOTOS_SIGNUP', 'open') !== 'closed',

  /**
   * Origines admises pour une écriture authentifiée par cookie, en plus de
   * l'hôte lui-même. Le serveur de développement Vite (5173) en fait partie.
   */
  allowedOrigins: () => String(env('KIBOTOS_ALLOWED_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173'))
    .split(',').map((s) => s.trim()).filter(Boolean),

  /**
   * Origines de l'application mobile native (Capacitor) : Android sert ses
   * pages depuis `http(s)://localhost`, iOS depuis `capacitor://localhost`.
   * Elles appellent l'API avec un jeton, jamais avec un cookie.
   */
  appOrigins: () => String(env('KIBOTOS_APP_ORIGINS', 'http://localhost,https://localhost,capacitor://localhost'))
    .split(',').map((s) => s.trim()).filter(Boolean),

  /** Derrière un proxy (nginx…), pour lire la vraie adresse du client. */
  trustProxy: () => env('KIBOTOS_TRUST_PROXY', 'loopback'),

  /** Tentatives de connexion admises par adresse et par fenêtre. */
  loginMaxAttempts: () => Number(env('KIBOTOS_LOGIN_MAX', 10)) || 10,
  loginWindowMs: () => (Number(env('KIBOTOS_LOGIN_WINDOW_MIN', 15)) || 15) * 60_000,

  /** Plafonds par collectionneur pour ses séries privées. */
  maxPrivateSeries: () => Number(env('KIBOTOS_MAX_PRIVATE_SERIES', 200)) || 200,
  maxImageBytes: () => (Number(env('KIBOTOS_MAX_IMAGE_MB', 8)) || 8) * 1024 * 1024,

  /**
   * Canal de service, pour le back-office seul : sa clé (32 caractères au
   * moins, partagée avec lui) et son port, toujours sur 127.0.0.1. Sans clé,
   * le canal ne s'ouvre pas.
   */
  serviceKey: () => env('KIBOTOS_SERVICE_KEY', ''),
  servicePort: () => Number(env('KIBOTOS_SERVICE_PORT', '')) || Number(env('PORT', 4000)) + 10,

  mongoPool: () => Number(env('MONGO_POOL', 20)) || 20,
};
