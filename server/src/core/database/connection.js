import { MongoClient } from 'mongodb';
import { config } from '../config/config.js';
import { ensureIndexes } from './indexes.js';
import { ensureSchemas } from './schemas.js';

let client;
let db;

/** `readOnly` : lire la base telle qu'elle est, sans y poser ni index ni règle. */
export async function connect({ readOnly = false } = {}) {
  if (db) return db;
  client = new MongoClient(config.mongoUrl(), {
    serverSelectionTimeoutMS: 8000,
    maxPoolSize: config.mongoPool(),
  });
  await client.connect();
  db = client.db(config.mongoDb());
  if (readOnly) return db;
  // Les règles d'abord : elles créent les collections, que les index se partagent ensuite.
  const unprotected = await ensureSchemas(db);
  if (unprotected.length) console.warn(`⚠ Règles non posées (droit collMod manquant) : ${unprotected.join(', ')}. Voir docs/donnees.md, « Ce que MongoDB vérifie ».`);
  await ensureIndexes(db);
  return db;
}

export function getDb() {
  if (!db) throw new Error('Base non connectée');
  return db;
}

/** Une autre base du même serveur : recharger une copie à côté, sans toucher à la courante. */
export function siblingDb(name) {
  if (!client) throw new Error('Base non connectée');
  return client.db(name);
}

export async function ping() {
  await getDb().command({ ping: 1 });
  return true;
}

export async function close() {
  if (client) await client.close();
  client = undefined;
  db = undefined;
}
