import { createWriteStream } from 'node:fs';
import { mkdir, rename } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';
import { BSON } from 'mongodb';
import { getDb } from '../../../core/database/connection.js';
import { rawDir, stampNow } from './backupFiles.js';

const ejson = (value) => BSON.EJSON.stringify(value, { relaxed: false });

/** Un document par ligne : la base ne tient pas forcément en mémoire, ni à l'écriture ni à la lecture. */
async function* databaseLines(db, counts) {
  yield `{"database":${ejson(db.databaseName)},"exportedAt":${ejson(new Date())},"collections":{\n`;
  const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name).filter((name) => !name.startsWith('system.')).sort();
  for (const [i, name] of names.entries()) {
    yield `${i ? ',' : ''}${ejson(name)}:{"indexes":${ejson(await db.collection(name).indexes())},"documents":[\n`;
    counts[name] = 0;
    for await (const doc of db.collection(name).find()) {
      yield `${counts[name] ? ',' : ''}${ejson(doc)}\n`;
      counts[name] += 1;
    }
    yield ']}\n';
  }
  yield '}}\n';
}

/**
 * Toute la base, collection par collection, en EJSON compressé (types Mongo
 * conservés). Écrite sous un autre nom puis renommée : un fichier au bon nom
 * est un fichier entier.
 */
export async function dumpDatabase({ dir = rawDir(), label = 'full' } = {}) {
  const db = getDb();
  const counts = {};
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${db.databaseName}-${label}-${stampNow()}.ejson.gz`);
  const partial = `${file}.partiel`;
  await pipeline(databaseLines(db, counts), createGzip(), createWriteStream(partial, { mode: 0o600 }));
  await rename(partial, file);
  return { file, counts };
}
