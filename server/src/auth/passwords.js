import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

/**
 * Mots de passe : scrypt (intégré à Node, aucune dépendance).
 *
 * Format stocké : `scrypt$<log2 N>$<r>$<p>$<sel>$<empreinte>`. Les paramètres
 * voyagent avec l'empreinte : on peut les durcir plus tard sans invalider les
 * mots de passe existants (`needsRehash`).
 */
const scrypt = promisify(scryptCb);

const LOG_N = 15;            // N = 32768 → 32 Mo de mémoire, ~100 ms par essai
const R = 8;
const P = 1;
const KEYLEN = 64;
const MAXMEM = 256 * 1024 * 1024;

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 200;

const prepare = (password) => String(password ?? '').normalize('NFKC');

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(prepare(password), salt, KEYLEN, { N: 2 ** LOG_N, r: R, p: P, maxmem: MAXMEM });
  return ['scrypt', LOG_N, R, P, salt.toString('base64'), hash.toString('base64')].join('$');
}

export async function verifyPassword(password, stored) {
  const parts = typeof stored === 'string' ? stored.split('$') : [];
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, logN, r, p, saltB64, hashB64] = parts;
  const expected = Buffer.from(hashB64, 'base64');
  if (!expected.length) return false;
  try {
    const hash = await scrypt(prepare(password), Buffer.from(saltB64, 'base64'), expected.length, {
      N: 2 ** Number(logN), r: Number(r), p: Number(p), maxmem: MAXMEM,
    });
    return timingSafeEqual(hash, expected);
  } catch {
    return false;
  }
}

/*
 * Empreinte factice : quand l'identifiant n'existe pas, on calcule quand même
 * un scrypt, pour que le temps de réponse ne révèle pas quels comptes existent.
 */
let decoy;
export async function verifyDecoy(password) {
  decoy ??= await hashPassword(randomBytes(12).toString('hex'));
  await verifyPassword(password, decoy);
  return false;
}

export function needsRehash(stored) {
  const parts = String(stored ?? '').split('$');
  return parts[0] !== 'scrypt' || Number(parts[1]) < LOG_N;
}

/** Message d'erreur si le mot de passe ne convient pas, sinon null. */
export function passwordProblem(password, username) {
  const pw = String(password ?? '');
  if (pw.length < PASSWORD_MIN) return `Le mot de passe doit faire au moins ${PASSWORD_MIN} caractères`;
  if (pw.length > PASSWORD_MAX) return `Le mot de passe ne doit pas dépasser ${PASSWORD_MAX} caractères`;
  if (username && pw.toLowerCase() === String(username).toLowerCase()) {
    return 'Le mot de passe ne peut pas être l\'identifiant';
  }
  return null;
}
