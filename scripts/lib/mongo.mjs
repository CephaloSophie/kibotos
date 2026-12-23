import { spawnSync } from 'node:child_process';
import { MongoClient } from 'mongodb';
import { ROOT } from '../../server/src/core/config/environment.js';
import { abort, log, ok } from './console.mjs';

/** L'adresse de la base que fournit docker-compose.yml : la seule que Docker démarre. */
const LOCAL_DOCKER = /^mongodb:\/\/(127\.0\.0\.1|localhost):27019(\/|\?|$)/;
const hidePassword = (url) => url.replace(/\/\/[^@/]*@/, '//…@');
const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** Ouvre MongoDB le temps d'une tâche. */
export async function withMongo(url, task, { timeoutMs = 4000 } = {}) {
  const client = new MongoClient(url, { serverSelectionTimeoutMS: timeoutMs });
  try {
    await client.connect();
    return await task(client);
  } finally {
    await client.close().catch(() => {});
  }
}

const isReachable = (url, timeoutMs) => withMongo(url, (client) => client.db('admin').command({ ping: 1 }), { timeoutMs })
  .then(() => true, () => false);

/**
 * MongoDB répond, ou on ne va pas plus loin.
 *
 * Docker ne fournit que la base locale. Pour toute autre adresse (un serveur où
 * MongoDB tourne déjà, à côté d'autres applications), on n'en démarre jamais un
 * second. `KIBOTOS_SANS_DOCKER` (profil prod) couvre aussi le cas où le .env
 * manque : l'adresse retomberait alors sur la locale.
 */
export async function ensureMongo(url) {
  if (await isReachable(url, 1500)) return ok('MongoDB déjà en écoute');
  if (process.env.KIBOTOS_SANS_DOCKER === '1' || !LOCAL_DOCKER.test(url)) {
    abort(`MongoDB injoignable (${hidePassword(url)}) : vérifiez le .env (identifiants, hôte, port).`);
  }
  if (spawnSync('docker', ['version'], { stdio: 'ignore' }).status !== 0) {
    abort('MongoDB injoignable et Docker absent.', `Installez MongoDB, ou Docker, puis relancez. Adresse attendue : ${url}`);
  }
  log('Démarrage de MongoDB (Docker)…');
  if (spawnSync('docker', ['compose', 'up', '-d'], { cwd: ROOT, stdio: 'inherit' }).status !== 0) {
    abort('« docker compose up -d » a échoué.');
  }
  for (let i = 0; i < 40; i += 1) {
    if (await isReachable(url, 1000)) return ok('MongoDB prêt');
    await sleep(750);
  }
  return abort('MongoDB ne répond pas après 30 s.');
}
