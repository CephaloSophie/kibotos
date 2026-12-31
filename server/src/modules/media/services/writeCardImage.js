import { decodeBase64Image } from '../domain/imageFormats.js';
import { writeSeriesImage } from './imageStorage.js';

/** Écrit le visuel envoyé pour une nouvelle carte ; `null` s'il n'y en a pas. */
export async function writeCardImage(series, index, imageBase64) {
  if (!imageBase64) return null;
  const { buf, ext } = decodeBase64Image(imageBase64, 'Visuel');
  return writeSeriesImage(series, String(index).padStart(3, '0'), buf, ext);
}
