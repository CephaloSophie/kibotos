import { mkdtempSync } from 'node:fs';
import { rm } from 'node:fs/promises';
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
process.env.KIBOTOS_SERVICE_KEY = 'cle-de-service-des-tests-0123456789abcdef';
// Sans attendre : le module importé juste après celui-ci lit déjà ces réglages.
process.env.KIBOTOS_STORAGE_DIR = mkdtempSync(path.join(os.tmpdir(), 'kibotos-storage-'));

const db = await import('../src/core/database/connection.js');
const { createApp } = await import('../src/app/app.js');
const { createServiceApp } = await import('../src/app/serviceApp.js');
const { flushStaleSeries } = await import('../src/modules/series/services/statsQueue.js');
const { fingerprint } = await import('../src/modules/economy/domain/publicationSchema.js');
const { forgetPublication, publicationState } = await import('../src/modules/economy/services/publication.js');
const { createUser } = await import('../src/modules/users/services/createUser.js');
const { ensureDefaultCategory } = await import('../src/modules/categories/services/ensureDefaultCategory.js');
const { col: collections } = await import('../src/core/database/collections.js');
const { ensureIndexes } = await import('../src/core/database/indexes.js');
const { PUBLIC_DIR, STORAGE_DIR } = await import('../src/modules/media/services/imageStorage.js');

export const col = collections;

/** Une image PNG de 1 × 1 pixel, en base64. */
export const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

/** L'auteur d'un appel de service, tel que le back-office l'envoie. */
export const actorHeader = (user) => Buffer.from(JSON.stringify({
  _id: String(user._id), username: user.username, displayName: user.displayName, role: user.role,
})).toString('base64url');

/** La fiche d'un validateur, telle que le back-office la transmet. */
export const reviewerOf = ({ user }) => ({
  _id: String(user._id), username: user.username, displayName: user.displayName, role: user.role, status: user.status,
});

/** Le canal de service, au nom d'un membre de l'équipe : `/service/…`. */
export class StaffClient {
  constructor(base, user) { this.base = base; this.user = user; }

  async req(method, url, body, extra = {}) {
    const res = await fetch(this.base + url, {
      method,
      headers: {
        'x-kibotos-service-key': process.env.KIBOTOS_SERVICE_KEY,
        'x-kibotos-actor': actorHeader(this.user),
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...extra,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    // Les compteurs des collectionneurs suivent avec un délai : les tests ne l'attendent pas.
    if (method !== 'GET') await flushStaleSeries();
    return { status: res.status, data, headers: res.headers, text };
  }

  get(url, extra) { return this.req('GET', url, undefined, extra); }
  post(url, body = {}, extra) { return this.req('POST', url, body, extra); }
  put(url, body = {}, extra) { return this.req('PUT', url, body, extra); }
  patch(url, body = {}, extra) { return this.req('PATCH', url, body, extra); }
  del(url, extra) { return this.req('DELETE', url, undefined, extra); }
}

/** Des réglages complets, à retoucher selon le test. */
export const payloadOf = (over = {}) => ({
  accounts: {
    freeBinders: 3, freeBinderCapacity: null, freeScansPerDay: null, vipScansPerDay: null, vipExtraBinders: 0,
    welcome: { diamonds: 0, vipDays: 0, scans: 0 }, ...over.accounts,
  },
  rewards: { enabled: false, days: [1], vipMultiplier: 1, ...over.rewards },
  binderModels: over.binderModels ?? [],
  offers: over.offers ?? [],
  ads: { enabled: false, ...over.ads },
});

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
  // Un module du serveur importé avant ce fichier aurait déjà choisi le vrai dossier des visuels privés.
  if (STORAGE_DIR !== process.env.KIBOTOS_STORAGE_DIR) throw new Error('Importez server/test/helpers.js avant les modules du serveur');
  await db.connect();
  if (!db.getDb().databaseName.startsWith('kibotos_autotest_')) throw new Error('Base de test inattendue');
  // Les bases laissées par une exécution terminée partent, celles du back-office comprises.
  const { databases } = await db.getDb().admin().listDatabases({ nameOnly: true });
  const restes = databases.map((d) => d.name).filter((name) => {
    const pid = Number(name.match(/^kibotos(?:_backoffice)?_autotest_(\d+)(?:_neuve)?$/)?.[1]);
    return pid && name !== TEST_DB && !vivant(pid);
  });
  if (restes.length) {
    const nettoyage = await new MongoClient(process.env.MONGO_URL || 'mongodb://127.0.0.1:27019').connect();
    for (const name of restes) await nettoyage.db(name).dropDatabase();
    await nettoyage.close();
  }
  await viderBase();
  await ensureIndexes(db.getDb());
  const category = await ensureDefaultCategory();
  const server = await new Promise((resolve) => {
    const s = createApp().listen(0, '127.0.0.1', () => resolve(s));
  });
  const service = await new Promise((resolve) => {
    const s = createServiceApp().listen(0, '127.0.0.1', () => resolve(s));
  });
  forgetPublication();
  const base = `http://127.0.0.1:${server.address().port}`;
  const serviceBase = `http://127.0.0.1:${service.address().port}`;
  const created = { series: [] };

  return {
    base,
    serviceBase,
    category,
    /** Publie des réglages d'économie, comme le ferait le back-office. */
    async publish(staff, over) {
      const payload = payloadOf(over);
      return staff.put('/service/economy/publication', {
        revision: publicationState().revision + 1, hash: fingerprint(payload), payload,
      });
    },
    created,
    client: () => new Client(base),
    async makeUser(username, role = 'user', password = 'motdepasse-solide') {
      const user = await createUser({ username, password, role, displayName: username[0].toUpperCase() + username.slice(1), categoryIds: [category._id] });
      const c = new Client(base);
      await c.login(username, password);
      return { user, client: c, password, staff: role === 'user' ? null : new StaffClient(serviceBase, user) };
    },
    async stop() {
      await new Promise((resolve) => server.close(resolve));
      await new Promise((resolve) => service.close(resolve));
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
