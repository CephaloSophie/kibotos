import path from 'node:path';
import { config } from '../../../core/config/config.js';
import { HttpError } from '../../../core/http/HttpError.js';

/** Nom de fichier sûr : pas d'échappement hors du dossier de la série. */
export function safeFileName(name) {
  const base = path.basename(String(name).replace(/\\/g, '/'));
  if (!base || base === '.' || base === '..') return null;
  return base.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 120);
}

/**
 * Reconnaît une image à ses premiers octets, pas à ce qu'elle prétend être :
 * un fichier HTML ou SVG déguisé en « .jpg » est refusé.
 */
export function sniffImage(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return '.png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return '.jpg';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return '.webp';
  if (buf.toString('ascii', 0, 3) === 'GIF') return '.gif';
  if (buf.toString('ascii', 4, 8) === 'ftyp' && /avi[fs]/.test(buf.toString('ascii', 8, 12))) return '.avif';
  return null;
}

/** Décode un visuel base64 (`data:image/…;base64,…` ou brut) et le vérifie. */
export function decodeBase64Image(value, label = 'Image') {
  const str = String(value ?? '');
  const m = str.match(/^data:([\w/+.-]+);base64,(.*)$/s);
  const payload = m ? m[2] : str;
  const buf = Buffer.from(payload.replace(/\s/g, ''), 'base64');
  if (!buf.length) throw new HttpError(400, `${label} : base64 illisible`);
  if (buf.length > config.maxImageBytes()) {
    throw new HttpError(413, `${label} : ${Math.round(buf.length / 1024 / 1024)} Mo, au-delà de la limite de ${Math.round(config.maxImageBytes() / 1024 / 1024)} Mo`);
  }
  const ext = sniffImage(buf);
  if (!ext) throw new HttpError(400, `${label} : ce n'est pas une image reconnue (PNG, JPEG, WebP, GIF ou AVIF)`);
  return { buf, ext };
}

/** Vérifie un visuel déjà en mémoire (extrait d'un ZIP). */
export function checkImageBuffer(buf, label = 'Image') {
  if (buf.length > config.maxImageBytes()) throw new HttpError(413, `${label} : trop lourde`);
  const ext = sniffImage(buf);
  if (!ext) throw new HttpError(400, `${label} : ce n'est pas une image reconnue`);
  return ext;
}
