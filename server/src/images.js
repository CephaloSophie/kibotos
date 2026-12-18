import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.js';
import { HttpError } from './lib.js';

/**
 * Où vivent les visuels.
 *
 * - **Catalogue** : `public/images/…`, servis à tous par `/images`. Les séries
 *   historiques gardent leur dossier (`images/103`) ; une nouvelle série
 *   reçoit `images/s/<id de la série>` — l'identifiant évite toute collision
 *   entre deux jeux qui auraient chacun leur « 103 ».
 * - **Séries privées** : `storage/<id du collectionneur>/<id de la série>`,
 *   hors du dossier public, servis par `/media/…` à leur seul propriétaire.
 *
 * Le chemin enregistré sur la carte (`images/…` ou `media/…`) est aussi son
 * adresse : le client n'a rien à savoir de plus.
 */
export const PUBLIC_DIR = path.resolve(import.meta.dirname, '../../public');
// Visuels privés : hors du dossier public. Un volume à part en production
// (KIBOTOS_STORAGE_DIR) ; le point d'entrée charge le .env avant ce module.
export const STORAGE_DIR = path.resolve(process.env.KIBOTOS_STORAGE_DIR || path.join(import.meta.dirname, '../../storage'));

export function imageBaseDirFor({ ownerId, seriesId }) {
  return ownerId ? `media/${ownerId}/${seriesId}` : `images/s/${seriesId}`;
}

/** Chemin absolu d'un visuel enregistré, ou null s'il sort de son dossier. */
export function absoluteImagePath(rel) {
  const clean = String(rel ?? '').replace(/^\/+/, '');
  let base;
  let abs;
  if (clean.startsWith('media/')) {
    base = STORAGE_DIR;
    abs = path.resolve(STORAGE_DIR, clean.slice('media/'.length));
  } else if (clean.startsWith('images/')) {
    base = PUBLIC_DIR;
    abs = path.resolve(PUBLIC_DIR, clean);
  } else {
    return null;
  }
  return abs.startsWith(base + path.sep) ? abs : null;
}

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

/**
 * Écrit un visuel dans le dossier de la série et renvoie son chemin
 * enregistrable sur la carte.
 */
export async function writeSeriesImage(series, fileStem, buf, ext) {
  const baseDir = series.imageBaseDir;
  const dirAbs = absoluteImagePath(`${baseDir}/x`);
  if (!dirAbs) throw new HttpError(500, 'Dossier d\'images de la série invalide');
  const dir = path.dirname(dirAbs);
  await mkdir(dir, { recursive: true });

  const stem = String(fileStem ?? 'carte').replace(/\.[a-z0-9]+$/i, '');
  const file = safeFileName(`${stem}${ext}`) || `carte${ext}`;
  await writeFile(path.join(dir, file), buf);
  return `${baseDir}/${file}`;
}

/*
 * Dos de carte propre à la série, si un fichier « dos » a été déposé dans son
 * dossier d'images. Sans lui, le client dessine un dos générique.
 */
export function seriesBackImage(series) {
  const base = series?.imageBaseDir;
  if (!base) return null;
  for (const ext of ['webp', 'png', 'jpg', 'jpeg']) {
    const rel = `${base}/dos.${ext}`;
    const abs = absoluteImagePath(rel);
    if (abs && existsSync(abs)) return `/${rel}`;
  }
  return null;
}
