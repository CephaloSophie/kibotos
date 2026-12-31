import path from 'node:path';
import { checkImageBuffer, decodeBase64Image, safeFileName } from '../../media/domain/imageFormats.js';
import { writeSeriesImage } from '../../media/services/imageStorage.js';
import { lookupZip } from '../domain/zipImages.js';

const base64Bytes = (data) => (typeof data === 'string' ? Math.floor(data.length * 0.75) : 0);

/** Ce que les visuels d'un import pèseront sur le disque, sans en décoder aucun. */
export function incomingBytes(cards, logo, zipIndex) {
  return cards.reduce(
    (total, card) => total + (card.imageBase64 ? base64Bytes(card.imageBase64) : lookupZip(zipIndex, card)?.header.size ?? 0),
    base64Bytes(logo?.base64 ?? logo),
  );
}

/** Chemin déjà présent dans public/ (séries historiques, données de départ). */
function catalogPath(image, imageBaseDir) {
  const clean = String(image).replace(/^\/+/, '');
  return clean.startsWith('images/') ? clean : `${imageBaseDir}/${safeFileName(clean)}`;
}

/**
 * Les visuels d'un import : ceux du fichier (base64) et de l'archive sont
 * vérifiés puis écrits, le reste garde son chemin.
 *
 * @returns `imageOf`, le chemin retenu pour chaque carte (null sans visuel),
 *   et le compte rendu que l'écran affiche
 */
export async function importImages(cards, target, { zipIndex, isPrivate }) {
  const imageOf = new Map();
  const report = { imagesWritten: 0, imagesFromZip: 0, imagesFromBase64: 0, imagesMissing: [] };

  for (const card of cards) {
    const label = `Carte ${card.number}`;
    const entry = card.imageBase64 ? null : lookupZip(zipIndex, card);
    if (card.imageBase64) {
      const { buf, ext } = decodeBase64Image(card.imageBase64, label);
      const name = card.imageFile ?? String(card.index).padStart(3, '0');
      imageOf.set(card, await writeSeriesImage(target, name, buf, ext));
      report.imagesFromBase64 += 1;
    } else if (entry) {
      const buf = entry.getData();
      imageOf.set(card, await writeSeriesImage(target, path.basename(entry.entryName), buf, checkImageBuffer(buf, label)));
      report.imagesFromZip += 1;
    } else if (card.image && !isPrivate) {
      imageOf.set(card, catalogPath(card.image, target.imageBaseDir));
    } else if (!card.remoteImage) {
      report.imagesMissing.push(card.number);
    }
  }
  report.imagesWritten = report.imagesFromBase64 + report.imagesFromZip;
  return { imageOf: (card) => imageOf.get(card) ?? null, report };
}

/** Le logo de la série : `{ base64 }`, une adresse `data:`, ou le chemin d'un visuel du catalogue. */
export async function importLogo(logo, target, { isPrivate }) {
  const isText = typeof logo === 'string';
  const data = isText && /^data:/.test(logo) ? logo : (typeof logo === 'object' && logo?.base64) || null;
  if (data) {
    const { buf, ext } = decodeBase64Image(data, 'Logo');
    return writeSeriesImage(target, '_logo', buf, ext);
  }
  return isText && !isPrivate ? logo : null;
}
