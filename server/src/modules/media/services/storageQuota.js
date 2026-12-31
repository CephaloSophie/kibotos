import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { config } from '../../../core/config/config.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { STORAGE_DIR } from './imageStorage.js';

const inMb = (bytes) => Math.ceil(bytes / 1024 / 1024);

/** Ce que les visuels d'un compte occupent. Mesuré sur le disque : un compteur en base finirait par mentir. */
export async function storageUsed(ownerId) {
  const dir = path.join(STORAGE_DIR, String(ownerId));
  const entries = await readdir(dir, { recursive: true, withFileTypes: true }).catch(() => []);
  const files = entries.filter((entry) => entry.isFile());
  const sizes = await Promise.all(files.map((file) => stat(path.join(file.parentPath, file.name)).then((s) => s.size, () => 0)));
  return sizes.reduce((total, size) => total + size, 0);
}

/**
 * Refuse des visuels qui feraient dépasser le plafond du compte, avant d'en
 * écrire un seul. Une série rechargée compte ses anciens visuels et les
 * nouveaux : près du plafond, mieux vaut refuser que déborder.
 */
export async function assertStorageRoom(ownerId, incomingBytes) {
  if (!incomingBytes) return;
  const max = config.maxStorageBytes();
  const used = await storageUsed(ownerId);
  if (used + incomingBytes <= max) return;
  throw new HttpError(
    413,
    `Vos séries personnelles occupent ${inMb(used)} Mo sur ${inMb(max)}, et ces visuels en demandent ${inMb(incomingBytes)} de plus. `
    + 'Réduisez leurs images, ou supprimez une série personnelle.',
  );
}
