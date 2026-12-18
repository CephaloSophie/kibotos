import { mkdtemp, rm } from 'node:fs/promises';
import { MongoClient } from 'mongodb';
import os from 'node:os';
import path from 'node:path';

/*
 * Une base jetable par exécution de `npm test` : `kibotos_autotest_<pid du
 * lanceur>`, partagée par ses fichiers (qui passent un par un) et vidée par
 * chacun, au début et à la fin. Jamais la base réelle, ni pokedex_test.
 *
 * Pourquoi pas une base par fichier : chacune ouvre environ 170 fichiers dans
 * MongoDB, qui ne les referme qu'une minute après sa suppression. Le conteneur
 * local plafonne à 1 024 fichiers ouverts : à cinq fichiers de test, MongoDB
 * s'arrêtait net (erreur 24, « too many open files »), le 18 décembre 2026.
 * Vider une base garde ses fichiers ; en créer une nouvelle en ouvre d'autres.
 */
export const TEST_DB = `kibotos_autotest_${process.ppid}`;
process.env.MONGO_DB = TEST_DB;
process.env.KIBOTOS_SIGNUP = 'open';
process.env.KIBOTOS_STORAGE_DIR = await mkdtemp(path.join(os.tmpdir(), 'kibotos-storage-'));

const db = await import('../src/db.js');
const { createApp } = await import('../src/app.js');
const { createUser } = await import('../src/users.js');
const { ensureDefaultCategory } = await import('../src/migrate-multiuser.js');
const { PUBLIC_DIR } = await import('../src/images.js');

export const { col } = db;

/** Une image PNG de 1 × 1 pixel, en base64. */
export const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

/** Client HTTP minimal, avec son cookie de session (ou son jeton Bearer). */
export class Client {
  constructor(base) {
    this.base = base;
    this.cookie = null;
    this.token = null;
    this.headers = {};
  }

  async req(method, url, body, extra = {}) {
    const headers = { ...this.headers, ...extra };
    if (this.cookie) headers.cookie = this.cookie;
    if (this.token) headers.authorization = `Bearer ${this.token}`;
    let payload;
    if (body !== undefined) {
      headers['content-type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    const res = await fetch(this.base + url, { method, headers, body: payload, redirect: 'manual' });
    for (const raw of res.headers.getSetCookie?.() ?? []) {
      const pair = raw.split(';')[0];
      const value = pair.slice(pair.indexOf('=') + 1);
      this.cookie = value ? pair : null;
    }
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    return { status: res.status, data, headers: res.headers, text };
  }

  get(url, extra) { return this.req('GET', url, undefined, extra); }
  post(url, body = {}, extra) { return this.req('POST', url, body, extra); }
  patch(url, body = {}, extra) { return this.req('PATCH', url, body, extra); }
  del(url, extra) { return this.req('DELETE', url, undefined, extra); }

  async login(username, password, extra = {}) {
    const res = await this.post('/api/auth/login', { username, password, ...extra });
    if (res.status !== 200) throw new Error(`Connexion de ${username} : ${res.status} ${JSON.stringify(res.data)}`);
    if (res.data.token) this.token = res.data.token;
    this.user = res.data.user;
    return res;
  }
}

const vivant = (pid) => {
  try { process.kill(pid, 0); return true; } catch (err) { return err.code === 'EPERM'; }
};

/** Vide la base de test sans la supprimer : ses fichiers resservent au fichier suivant. */
async function viderBase() {
  const base = db.getDb();
  if (!base.databaseName.startsWith('kibotos_autotest_')) throw new Error('Base de test inattendue');
  for (const c of await base.listCollections({}, { nameOnly: true }).toArray()) {
    if (!c.name.startsWith('system.')) await base.collection(c.name).deleteMany({});
  }
}

/** Démarre l'application sur un port libre, avec une base vide. */
export async function startServer() {
  await db.connect();
  if (!db.getDb().databaseName.startsWith('kibotos_autotest_')) throw new Error('Base de test inattendue');
  // Les bases laissées par une exécution terminée (interrompue, ou la précédente) partent.
  const { databases } = await db.getDb().admin().listDatabases({ nameOnly: true });
  const restes = databases.map((d) => d.name).filter((name) => {
    const pid = Number(name.match(/^kibotos_autotest_(\d+)$/)?.[1]);
    return pid && name !== TEST_DB && !vivant(pid);
  });
  if (restes.length) {
    const nettoyage = await new MongoClient(process.env.MONGO_URL || 'mongodb://127.0.0.1:27019').connect();
    for (const name of restes) await nettoyage.db(name).dropDatabase();
    await nettoyage.close();
  }
  await viderBase();
  await db.ensureIndexes(db.getDb());
  const category = await ensureDefaultCategory();
  const server = await new Promise((resolve) => {
    const s = createApp().listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const created = { series: [] };

  return {
    base,
    category,
    created,
    client: () => new Client(base),
    async makeUser(username, role = 'user', password = 'motdepasse-solide') {
      const user = await createUser({ username, password, role, displayName: username[0].toUpperCase() + username.slice(1), categoryIds: [category._id] });
      const c = new Client(base);
      await c.login(username, password);
      return { user, client: c, password };
    },
    async stop() {
      await new Promise((resolve) => server.close(resolve));
      // Visuels écrits par les tests dans le catalogue public.
      for (const id of created.series) {
        await rm(path.join(PUBLIC_DIR, 'images', 's', String(id)), { recursive: true, force: true });
      }
      await rm(process.env.KIBOTOS_STORAGE_DIR, { recursive: true, force: true });
      await viderBase();
      await db.close();
    },
  };
}
