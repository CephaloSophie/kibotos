import { mkdir, readdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { withBackoffice } from './withBackoffice.js';

const KEEP = 40;
/** Une session ne se restaure pas : son porteur se reconnecte. */
const SKIPPED = new Set(['staffSessions']);

/** Toute la base du back-office, en EJSON, dans `backoffice/server/backups/`. */
await withBackoffice(async () => {
  const db = mongoose.connection.db;
  if (!db) throw new Error('Base non connectée');
  const collections: Record<string, unknown[]> = {};
  for (const { name } of await db.listCollections({}, { nameOnly: true }).toArray()) {
    if (!SKIPPED.has(name)) collections[name] = await db.collection(name).find().toArray();
  }
  const dir = path.resolve(import.meta.dirname, '../../backups');
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  const file = path.join(dir, `${db.databaseName}-${stamp}.ejson`);
  const text = mongoose.mongo.BSON.EJSON.stringify({ database: db.databaseName, at: new Date(), collections }, { relaxed: false });
  await writeFile(file, text, { mode: 0o600 });

  const mine = (await readdir(dir)).filter((f) => f.startsWith(`${db.databaseName}-`) && f.endsWith('.ejson')).sort();
  for (const old of mine.slice(0, Math.max(0, mine.length - KEEP))) await unlink(path.join(dir, old));
  console.log(`✔ ${file}`);
});
