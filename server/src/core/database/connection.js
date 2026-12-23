import { MongoClient } from 'mongodb';
import { config } from '../config/config.js';
import { ensureIndexes } from './indexes.js';

let client;
let db;

export async function connect() {
  if (db) return db;
  client = new MongoClient(config.mongoUrl(), {
    serverSelectionTimeoutMS: 8000,
    maxPoolSize: config.mongoPool(),
  });
  await client.connect();
  db = client.db(config.mongoDb());
  await ensureIndexes(db);
  return db;
}

export function getDb() {
  if (!db) throw new Error('Base non connectée');
  return db;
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
