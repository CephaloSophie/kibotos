import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { BSON } from 'mongodb';
import { getDb } from '../../../core/database/connection.js';
import { rawDir, stampNow } from './backupFiles.js';

/** Toute la base, collection par collection, en EJSON (types Mongo conservés). */
export async function dumpDatabase() {
  const db = getDb();
  const out = { database: db.databaseName, exportedAt: new Date().toISOString(), collections: {} };
  for (const { name } of await db.listCollections({}, { nameOnly: true }).toArray()) {
    out.collections[name] = {
      indexes: await db.collection(name).indexes(),
      documents: await db.collection(name).find({}).toArray(),
    };
  }
  await mkdir(rawDir(), { recursive: true });
  const file = path.join(rawDir(), `${db.databaseName}-full-${stampNow()}.ejson`);
  await writeFile(file, BSON.EJSON.stringify(out, { relaxed: false }));
  const counts = Object.fromEntries(Object.entries(out.collections).map(([k, v]) => [k, v.documents.length]));
  return { file, counts };
}
