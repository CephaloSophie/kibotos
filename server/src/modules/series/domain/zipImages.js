import path from 'node:path';
import AdmZip from 'adm-zip';
import { HttpError } from '../../../core/http/HttpError.js';
import { normalize, slugify } from '../../../core/text.js';

const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif']);
const MAX_ZIP_BYTES = 1024 * 1024 * 1024;

/** Index du contenu d'un zip : nom de base normalisé -> entrée. */
export function indexZip(buffer) {
  const zip = new AdmZip(buffer);
  const map = new Map();
  let total = 0;
  for (const entry of zip.getEntries()) {
    if (entry.isDirectory) continue;
    const base = path.basename(entry.entryName);
    if (!IMAGE_EXT.has(path.extname(base).toLowerCase())) continue;
    // Taille annoncée avant décompression : une archive piégée (« zip bomb »)
    // est refusée sans être dépliée.
    total += entry.header.size ?? 0;
    if (total > MAX_ZIP_BYTES) throw new HttpError(413, 'Archive d\'images trop lourde une fois décompressée');
    const key = normalize(base);
    map.set(key, entry);
    // Permet de retrouver « 001.jpg » par « 001 », « 1 » ou « 001/103 ».
    const stem = key.replace(/\.[^.]+$/, '');
    if (!map.has(stem)) map.set(stem, entry);
    const num = stem.match(/(\d{1,4})\s*$/);
    if (num && !map.has(String(Number(num[1])))) map.set(String(Number(num[1])), entry);
  }
  return map;
}

export function lookupZip(zipIndex, card) {
  if (!zipIndex) return null;
  const candidates = [
    card.imageFile,
    card.image && path.basename(card.image),
    `${String(card.index).padStart(3, '0')}.jpg`,
    `${String(card.index).padStart(3, '0')}`,
    `${card.index}`,
    card.number && String(card.number).replace('/', '-'),
    card.name && slugify(card.name),
  ].filter(Boolean);
  for (const c of candidates) {
    const hit = zipIndex.get(normalize(path.basename(String(c))));
    if (hit) return hit;
  }
  return null;
}
