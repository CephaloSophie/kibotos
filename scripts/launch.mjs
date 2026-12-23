#!/usr/bin/env node
/**
 * Lance Kibôtos : MongoDB démarré au besoin (Docker), séries importées au
 * premier lancement, front recompilé s'il a changé, puis le serveur.
 *
 *   npm start      → l'environnement local, un seul port
 *   npm run dev    → l'environnement dev, rechargement à chaud (serveur et Vite)
 *
 * L'environnement : `KIBOTOS_ENV`, sinon `local` (docs/environnements.md).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { loadEnvironment, ROOT } from '../server/src/core/config/environment.js';
import { buildIfStale, installIfMissing } from './lib/build.mjs';
import { abort, log, ok, warn } from './lib/console.mjs';
import { ensureMongo, withMongo } from './lib/mongo.mjs';
import { ProcessGroup } from './lib/processes.mjs';

const DEV = process.argv.includes('--dev');
const CLIENT = path.join(ROOT, 'client');

if (DEV) process.env.KIBOTOS_ENV ||= 'dev';
try {
  loadEnvironment();
} catch (err) {
  abort(err.message);
}
const { config } = await import('../server/src/core/config/config.js');

/** Une base neuve reçoit les séries de data/. */
async function seedIfEmpty() {
  const count = await withMongo(config.mongoUrl(), (client) => client.db(config.mongoDb()).collection('series').countDocuments({}));
  if (count > 0) return;
  const data = path.join(ROOT, 'data');
  const files = existsSync(data) ? readdirSync(data).filter((name) => name.endsWith('.json')) : [];
  if (!files.length) return warn('Base vide et aucun JSON dans data/ — importez une série depuis l\'interface.');
  log(`Premier lancement : import de ${files.length} série(s) depuis data/…`);
  spawnSync(process.execPath, ['scripts/seed.mjs'], { cwd: ROOT, stdio: 'inherit' });
}

log(`Environnement « ${process.env.KIBOTOS_ENV} », base « ${config.mongoDb()} »`);
await ensureMongo(config.mongoUrl());
await seedIfEmpty();

const group = new ProcessGroup(ROOT);
if (DEV) {
  installIfMissing(CLIENT);
  group.start(process.execPath, ['--watch-path=server/src', 'server/src/index.js']);
  group.start('npm', ['run', 'dev'], { cwd: CLIENT, env: { VITE_API_PORT: String(config.port()) } });
} else {
  const built = buildIfStale({
    name: 'application et vitrine',
    cwd: CLIENT,
    sources: ['src', 'index.html', 'vitrine.html', 'package.json', 'vite.config.js', '../package.json'],
    outputs: ['dist/index.html', 'dist/vitrine.html'],
  });
  ok(built ? 'Front compilé' : 'Front déjà à jour');
  group.start(process.execPath, ['server/src/index.js']);
}
