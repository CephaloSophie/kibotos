import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { config } from '../../../core/config/config.js';
import { ROOT } from '../../../core/config/environment.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { safeFileName } from '../domain/imageFormats.js';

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
export const PUBLIC_DIR = path.join(ROOT, 'public');

// Visuels privés : hors du dossier public. Un volume à part en production
// (KIBOTOS_STORAGE_DIR) ; le point d'entrée charge le .env avant ce module.
export const STORAGE_DIR = config.storageDir();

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

const MIME = { '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif' };

/** Un visuel enregistré, prêt à embarquer dans un JSON ; null s'il manque. */
export async function readImageAsBase64(rel) {
  const file = rel ? absoluteImagePath(rel) : null;
  if (!file) return null;
  try {
    const mime = MIME[path.extname(file).toLowerCase()] ?? 'image/jpeg';
    return { dataUrl: `data:${mime};base64,${(await readFile(file)).toString('base64')}`, fileName: path.basename(file) };
  } catch {
    return null;
  }
}
