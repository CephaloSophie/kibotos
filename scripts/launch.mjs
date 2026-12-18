#!/usr/bin/env node
/**
 * Lanceur unique : vérifie MongoDB (le démarre via Docker si besoin),
 * importe les séries au premier lancement, compile le front puis sert l'app.
 *
 *   npm start        → production locale (front compilé, un seul port)
 *   npm run dev      → serveur API + Vite en rechargement à chaud
 */
import { spawn, spawnSync } from 'node:child_process';
// Charge .env s'il existe (Node >= 20.6).
try { process.loadEnvFile(new URL('../.env', import.meta.url)); } catch { /* optionnel */ }
import { existsSync, statSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { MongoClient } from 'mongodb';

const ROOT = path.resolve(import.meta.dirname, '..');
const DEV = process.argv.includes('--dev');
const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27019';
const PORT = process.env.PORT || '4000';

const log = (msg) => console.log(`\x1b[36m›\x1b[0m ${msg}`);
const ok = (msg) => console.log(`\x1b[32m✔\x1b[0m ${msg}`);
const warn = (msg) => console.log(`\x1b[33m!\x1b[0m ${msg}`);
const fail = (msg) => console.error(`\x1b[31m✖\x1b[0m ${msg}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const run = (cmd, args, opts = {}) =>
  spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', ...opts });

async function mongoReachable(timeoutMs = 1500) {
  const client = new MongoClient(MONGO_URL, { serverSelectionTimeoutMS: timeoutMs });
  try {
    await client.connect();
    await client.db('admin').command({ ping: 1 });
    return true;
  } catch {
    return false;
  } finally {
    await client.close().catch(() => {});
  }
}

async function ensureMongo() {
  if (await mongoReachable()) return ok('MongoDB déjà en écoute');

  // Docker ne fournit que la base locale de docker-compose.yml. Pour toute autre
  // adresse (un serveur où MongoDB tourne déjà, à côté d'autres applications),
  // on n'en démarre jamais un second : on s'arrête.
  // KIBOTOS_SANS_DOCKER (posé par deploy/ecosystem.config.cjs) couvre aussi le
  // cas où le .env manque : MONGO_URL retomberait alors sur l'adresse locale.
  if (process.env.KIBOTOS_SANS_DOCKER === '1' || !/^mongodb:\/\/(127\.0\.0\.1|localhost):27019(\/|\?|$)/.test(MONGO_URL)) {
    fail(`MongoDB injoignable (${MONGO_URL.replace(/\/\/[^@/]*@/, '//…@')}) : vérifiez le .env (identifiants, hôte, port).`);
    process.exit(1);
  }

  const hasDocker = spawnSync('docker', ['version'], { stdio: 'ignore' }).status === 0;
  if (!hasDocker) {
    fail('MongoDB injoignable et Docker absent.');
    console.error('  Installez MongoDB, ou Docker, puis relancez. URL attendue : ' + MONGO_URL);
    process.exit(1);
  }

  log('Démarrage de MongoDB (Docker)…');
  const res = run('docker', ['compose', 'up', '-d']);
  if (res.status !== 0) {
    fail('« docker compose up -d » a échoué.');
    process.exit(1);
  }

  for (let i = 0; i < 40; i++) {
    if (await mongoReachable(1000)) return ok('MongoDB prêt');
    await sleep(750);
  }
  fail('MongoDB ne répond pas après 30 s.');
  process.exit(1);
}

async function seedIfEmpty() {
  const client = new MongoClient(MONGO_URL, { serverSelectionTimeoutMS: 4000 });
  try {
    await client.connect();
    const count = await client.db(process.env.MONGO_DB || 'pokedex').collection('series').countDocuments({});
    if (count > 0) return;
    const dataDir = path.join(ROOT, 'data');
    const files = existsSync(dataDir) ? readdirSync(dataDir).filter((f) => f.endsWith('.json')) : [];
    if (!files.length) return warn('Base vide et aucun JSON dans data/ — importez une série depuis l\'interface.');
    log(`Premier lancement : import de ${files.length} série(s) depuis data/…`);
    run(process.execPath, ['scripts/seed.mjs']);
  } catch {
    /* le serveur affichera l'erreur de connexion */
  } finally {
    await client.close().catch(() => {});
  }
}

function newestMtime(dir, exts) {
  let newest = 0;
  const walk = (d) => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) continue;
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (exts.some((e) => entry.name.endsWith(e))) newest = Math.max(newest, statSync(full).mtimeMs);
    }
  };
  if (existsSync(dir)) walk(dir);
  return newest;
}

function ensureClientDeps() {
  if (existsSync(path.join(ROOT, 'client/node_modules'))) return;
  log('Installation des dépendances du front…');
  const res = run('npm', ['--prefix', 'client', 'install', '--no-audit', '--no-fund']);
  if (res.status !== 0) {
    fail('Installation du front impossible.');
    process.exit(1);
  }
}

const mtime = (file) => (existsSync(file) ? statSync(file).mtimeMs : 0);

function buildClientIfNeeded() {
  const sourcesAt = Math.max(
    newestMtime(path.join(ROOT, 'client/src'), ['.jsx', '.js', '.css']),
    ...['index.html', 'admin.html', 'package.json', 'vite.config.js'].map((f) => mtime(path.join(ROOT, 'client', f))),
  );
  // Deux applications sortent du même build : la plus ancienne des deux décide.
  const builtAt = Math.min(...['index.html', 'admin.html'].map((f) => mtime(path.join(ROOT, 'client/dist', f))));
  if (builtAt > sourcesAt) return ok('Front déjà à jour');

  // Les outils de build ne s'installent que s'il faut compiler : un serveur
  // qui reçoit client/dist déjà construit n'en a pas besoin.
  ensureClientDeps();
  log('Compilation du front…');
  const res = run('npm', ['--prefix', 'client', 'run', 'build']);
  if (res.status !== 0) {
    fail('Compilation du front impossible.');
    process.exit(1);
  }
  ok('Front compilé');
}

/* ------------------------------------------------------------------ main */

await ensureMongo();
await seedIfEmpty();

const children = [];
const stop = () => {
  for (const c of children) c.kill('SIGINT');
  setTimeout(() => process.exit(0), 400);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

if (DEV) {
  ensureClientDeps();
  log('Mode développement');
  children.push(spawn(process.execPath, ['server/src/index.js'], {
    cwd: ROOT, stdio: 'inherit', env: { ...process.env, PORT },
  }));
  await sleep(600);
  children.push(spawn('npm', ['--prefix', 'client', 'run', 'dev'], {
    cwd: ROOT, stdio: 'inherit', env: { ...process.env, VITE_API_PORT: PORT },
  }));
  for (const c of children) c.on('exit', (code) => { if (code) stop(); });
} else {
  buildClientIfNeeded();
  console.log('');
  children.push(spawn(process.execPath, ['server/src/index.js'], {
    cwd: ROOT, stdio: 'inherit', env: { ...process.env, PORT },
  }));
  children[0].on('exit', (code) => process.exit(code ?? 0));
}
