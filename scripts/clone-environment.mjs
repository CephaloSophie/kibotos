#!/usr/bin/env node
/**
 * Copie la base locale dans celle d'un environnement de travail.
 *
 *   npm run env:clone -- --to dev         votre collection, pour développer dessus
 *   npm run env:clone -- --to recette     le catalogue publié seul : ni compte ni collection
 *   … --replace                           remplace ce que la destination contient déjà
 *
 * La base locale est seulement lue. Seules les bases de travail peuvent être
 * écrites : jamais « local », jamais « prod ». Les sessions ne sont pas
 * copiées, et une copie n'emporte pas les visuels des séries privées.
 */
import { environmentProblems, profileOf } from '../server/src/core/config/environment.js';
import { readArgs } from './lib/args.mjs';
import { abort, log, ok } from './lib/console.mjs';
import { withMongo } from './lib/mongo.mjs';

const TARGETS = ['dev', 'test', 'recette'];
const NEVER = new Set(['sessions']);
const CATALOGUE = {
  categories: { status: 'published' },
  series: { ownerId: null, status: 'published' },
  cards: { ownerId: null, published: true },
  migrations: {},
};
const CHUNK = 1000;

const { flag, option } = readArgs();
const to = option('--to');
if (!TARGETS.includes(to)) abort(`Destination attendue : --to ${TARGETS.join(' | ')}`);
const [source, target] = [profileOf('local').MONGO_DB, profileOf(to).MONGO_DB];
if (source === target || environmentProblems(to, { MONGO_DB: target }).length) abort(`« ${target} » n'est pas une base de ${to}.`);

await withMongo(process.env.MONGO_URL || 'mongodb://127.0.0.1:27019', async (client) => {
  const [from, into] = [client.db(source), client.db(target)];
  const present = await into.collection('users').estimatedDocumentCount() + await into.collection('series').estimatedDocumentCount();
  if (present && !flag('--replace')) abort(`« ${target} » contient déjà des données. Ajoutez --replace pour les remplacer.`);

  const names = to === 'recette'
    ? Object.keys(CATALOGUE)
    : (await from.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name).filter((n) => !NEVER.has(n));
  await into.dropDatabase();
  log(`${source} → ${target}`);
  for (const name of names) {
    let batch = [];
    let copied = 0;
    const flush = async () => {
      if (batch.length) await into.collection(name).insertMany(batch, { ordered: false });
      copied += batch.length;
      batch = [];
    };
    for await (const doc of from.collection(name).find(to === 'recette' ? CATALOGUE[name] : {})) {
      if (batch.push(doc) === CHUNK) await flush();
    }
    await flush();
    console.log(`  ${name.padEnd(14)} ${copied}`);
  }
});
ok(`Base « ${target} » prête : KIBOTOS_ENV=${to} npm start. Ses index se créent au démarrage.`);
