import { z } from 'zod';

const flag = (fallback: boolean) => z.string().optional()
  .transform((v) => (v === undefined || v === '' ? fallback : ['1', 'true', 'yes', 'on'].includes(v.toLowerCase())));

const schema = z.object({
  BACKOFFICE_HOST: z.string().default('127.0.0.1'),
  BACKOFFICE_PORT: z.coerce.number().int().min(1).max(65535).default(4050),
  BACKOFFICE_MONGO_URL: z.string().min(1).default('mongodb://127.0.0.1:27019'),
  BACKOFFICE_MONGO_DB: z.string().min(1).default('kibotos_backoffice'),
  BACKOFFICE_MASTER_KEY: z.string().default(''),
  BACKOFFICE_COOKIE_SECURE: flag(false),
  BACKOFFICE_SESSION_HOURS: z.coerce.number().int().min(1).max(168).default(12),
  BACKOFFICE_LOGIN_MAX: z.coerce.number().int().min(1).default(10),
  BACKOFFICE_TRUST_PROXY: z.string().default('loopback'),
  BACKOFFICE_FRONT_DIST: z.string().default(''),
  BACKOFFICE_PUBLISH_EVERY_MS: z.coerce.number().int().min(100).default(30_000),
  KIBOTOS_SERVICE_URL: z.url().default('http://127.0.0.1:4010'),
  KIBOTOS_SERVICE_KEY: z.string().min(32, 'KIBOTOS_SERVICE_KEY : 32 caractères au moins, la même que côté Kibôtos'),
});

/** Réglages lus une fois dans l'environnement, contrôlés avant tout démarrage. */
export interface AppConfig {
  readonly host: string;
  readonly port: number;
  readonly mongoUrl: string;
  readonly mongoDb: string;
  /** 32 octets en base64 ; vide : les clés des stores ne peuvent pas être enregistrées. */
  readonly masterKey: string;
  readonly cookieSecure: boolean;
  readonly sessionHours: number;
  readonly loginMaxAttempts: number;
  readonly trustProxy: string;
  readonly frontDist: string;
  readonly publishEveryMs: number;
  readonly serviceUrl: string;
  readonly serviceKey: string;
}

export function readConfig(env: NodeJS.ProcessEnv): AppConfig {
  // Une ligne « CLÉ= » du .env vaut « non réglée », pas « vide ».
  const given = Object.fromEntries(Object.entries(env).filter(([, v]) => v !== ''));
  const parsed = schema.safeParse(given);
  if (!parsed.success) {
    throw new Error(`Configuration du back-office invalide :\n${parsed.error.issues.map((i) => `  - ${i.path.join('.')} : ${i.message}`).join('\n')}`);
  }
  const v = parsed.data;
  return {
    host: v.BACKOFFICE_HOST,
    port: v.BACKOFFICE_PORT,
    mongoUrl: v.BACKOFFICE_MONGO_URL,
    mongoDb: v.BACKOFFICE_MONGO_DB,
    masterKey: v.BACKOFFICE_MASTER_KEY,
    cookieSecure: v.BACKOFFICE_COOKIE_SECURE,
    sessionHours: v.BACKOFFICE_SESSION_HOURS,
    loginMaxAttempts: v.BACKOFFICE_LOGIN_MAX,
    trustProxy: v.BACKOFFICE_TRUST_PROXY,
    frontDist: v.BACKOFFICE_FRONT_DIST,
    publishEveryMs: v.BACKOFFICE_PUBLISH_EVERY_MS,
    serviceUrl: v.KIBOTOS_SERVICE_URL.replace(/\/$/, ''),
    serviceKey: v.KIBOTOS_SERVICE_KEY,
  };
}
