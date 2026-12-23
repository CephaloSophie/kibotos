import { createWriteStream } from 'node:fs';
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { BSON } from 'mongodb';
import { col } from '../../../core/database/collections.js';
import { backupDir, keepLatest, stampNow } from './backupFiles.js';

const ejson = (value) => BSON.EJSON.stringify(value, { relaxed: false });

/** Ligne à ligne : le grand livre ne tient pas forcément en mémoire. */
async function* economyLines() {
  yield `{"at":${ejson(new Date())}`;
  for (const name of ['wallets', 'walletOps']) {
    yield `,"${name}":[\n`;
    let first = true;
    for await (const doc of col[name]().find()) {
      yield (first ? '' : ',\n') + ejson(doc);
      first = false;
    }
    yield ']';
  }
  yield '}\n';
}

/** Portefeuilles et opérations de tous les comptes, dans un seul fichier ; null s'il n'y en a aucun. */
export async function backupEconomy() {
  if (!(await col.wallets().findOne({}, { projection: { _id: 1 } }))) return null;
  const dir = backupDir();
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `economie-${stampNow()}.ejson`);
  await pipeline(economyLines, createWriteStream(file, { mode: 0o600 }));
  const all = (await readdir(dir)).filter((f) => /^economie-.*\.ejson$/.test(f)).sort();
  await keepLatest(all.map((f) => path.join(dir, f)));
  return file;
}
