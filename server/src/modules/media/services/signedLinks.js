import crypto from 'node:crypto';
import { config } from '../../../core/config/config.js';

/**
 * Liens signés vers les visuels d'une série privée.
 *
 * Une balise <img> n'envoie pas d'en-tête `Authorization` : l'application
 * mobile, qui s'authentifie par jeton, ne pourrait jamais afficher les visuels
 * de ses propres séries privées. Le serveur lui remet donc des adresses
 * signées, valables pour un dossier (`<compte>/<série>`) et un temps limité.
 *
 * Le secret vient de `KIBOTOS_MEDIA_SECRET` ; à défaut, il est tiré au
 * démarrage : un lien signé meurt alors avec le processus, et l'application
 * en redemande un en rechargeant la série.
 */
let processSecret = null;

function secret() {
  const fromEnv = config.mediaSecret();
  if (fromEnv) return fromEnv;
  processSecret ??= crypto.randomBytes(32);
  return processSecret;
}

const HOUR = 3600;

// L'échéance est arrondie à six heures : la même adresse revient d'une
// requête à l'autre, et le cache du téléphone garde les visuels.
const STEP = 6 * HOUR;
const TTL = 24 * HOUR;

const sign = (ownerId, seriesId, exp) => crypto
  .createHmac('sha256', secret())
  .update(`${ownerId}/${seriesId}/${exp}`)
  .digest('base64url')
  .slice(0, 32);

/** Paramètres à ajouter à l'adresse d'un visuel du dossier `<ownerId>/<seriesId>`. */
export function mediaQuery(ownerId, seriesId, now = Date.now()) {
  const exp = Math.ceil((Math.floor(now / 1000) + TTL) / STEP) * STEP;
  return `exp=${exp}&sig=${sign(String(ownerId), String(seriesId), exp)}`;
}

export function checkMediaSignature(ownerId, seriesId, exp, sig, now = Date.now()) {
  const expiry = Number(exp);
  if (!Number.isInteger(expiry) || expiry < Math.floor(now / 1000)) return false;
  if (typeof sig !== 'string' || sig.length !== 32) return false;
  const expected = Buffer.from(sign(ownerId, seriesId, expiry));
  const given = Buffer.from(sig);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

/** Adresse d'un visuel telle que l'application doit la demander. */
export function signedImage(image, series) {
  if (!image || !series?.ownerId || !String(image).startsWith('media/')) return image ?? null;
  return `${image}?${mediaQuery(series.ownerId, series._id)}`;
}
