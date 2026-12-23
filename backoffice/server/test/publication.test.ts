import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { fingerprint as ours } from '../src/modules/publication/services/fingerprint.js';
import { startStack, type Stack } from './support/startStack.js';

/** Un relais qu'on coupe : Kibôtos joignable, ou pas. */
let open = false;
let target = '';
const relay = createServer((req, res) => {
  if (!open) { req.socket.destroy(); return; }
  const chunks: Buffer[] = [];
  req.on('data', (c: Buffer) => chunks.push(c)).on('end', () => {
    const headers = { ...req.headers } as Record<string, string>;
    for (const name of ['host', 'connection', 'content-length', 'transfer-encoding']) delete headers[name];
    void fetch(target + req.url, { method: req.method ?? 'GET', headers, ...(chunks.length ? { body: Buffer.concat(chunks) } : {}) }).then(async (r) => {
      res.writeHead(r.status, { 'content-type': 'application/json' }).end(await r.text());
    });
  });
});

let stack: Stack;
before(async () => {
  await new Promise<void>((resolve) => { relay.listen(0, '127.0.0.1', resolve); });
  stack = await startStack({ serviceUrl: `http://127.0.0.1:${(relay.address() as AddressInfo).port}` });
  target = stack.kibotos.serviceBase;
});
after(async () => { relay.close(); await stack.stop(); });

test('la même empreinte des deux côtés, quel que soit l\'ordre des clés', async () => {
  const path = '../../../server/src/modules/economy/domain/publicationSchema.js';
  const { fingerprint: theirs } = await import(path) as { fingerprint: (v: unknown) => string };
  const value = { b: [1, null, { z: 'é', a: undefined }], a: { d: 1.5, c: true } };
  assert.equal(ours(value), theirs(value));
  assert.equal(ours({ a: 1, b: 2 }), ours({ b: 2, a: 1 }));
});

test('Kibôtos arrêté : aucune limite de classeurs devinée n\'est publiée', async () => {
  const { col } = await import('../../../server/test/helpers.js' as string) as { col: { settings: () => { updateOne: (f: object, u: object, o: object) => Promise<unknown> } } };
  await col.settings().updateOne({ _id: 'comptes' }, { $set: { maxBinders: 5 } }, { upsert: true });
  const { api } = await stack.member('garde');
  const ads = await api.get('/api/ads');
  assert.equal((await api.put('/api/ads', { version: 0, value: { ...ads.data.value, minSecondsBetweenInterstitials: 90 } })).status, 200);
  assert.equal((await api.get('/api/publication')).data.revision, 0, 'rien tant que la vraie limite est inconnue');
  assert.equal((await api.get('/api/accounts')).status, 503);

  open = true;
  await stack.backoffice.publication.service.retry();
  open = false;
  assert.equal((await api.get('/api/publication')).data.status, 'sent');
  const path = '../../../server/src/modules/economy/services/publication.js';
  const { current } = await import(path) as { current: () => { accounts: { freeBinders: number } } };
  assert.equal(current().accounts.freeBinders, 5);

  // Un autre réglage, Kibôtos de nouveau arrêté : la part connue est reprise telle quelle.
  assert.equal((await api.put('/api/ads', { version: 1, value: { ...ads.data.value, minSecondsBetweenInterstitials: 120 } })).status, 200);
  open = true;
  await stack.backoffice.publication.service.retry();
  open = false;
  assert.equal(current().accounts.freeBinders, 5);
});

test('Kibôtos arrêté : l\'enregistrement passe, l\'envoi attend, puis repart', async () => {
  const { api } = await stack.member('chef');
  const value = { enabled: true, days: [7], vipMultiplier: 1 };
  assert.equal((await api.put('/api/rewards', { version: 0, value })).status, 200);
  let view = (await api.get('/api/publication')).data;
  assert.equal(view.status, 'pending');
  assert.match(view.lastError, /ne répond pas/);
  assert.equal((await api.get('/api/players')).status, 503);

  open = true;
  await stack.backoffice.publication.service.retry();
  view = (await api.get('/api/publication')).data;
  assert.equal(view.status, 'sent');

  const player = (await stack.kibotos.makeUser('joueur')).client;
  assert.equal((await player.post('/api/economy/connexion')).data.state.diamonds, 7);
});

test('au démarrage : une base de Kibôtos revenue en arrière reçoit de nouveau les réglages', async () => {
  const { col } = await import('../../../server/test/helpers.js' as string) as { col: { settings: () => { deleteMany: (f: object) => Promise<unknown> } } };
  const path = '../../../server/src/modules/economy/services/publication.js';
  const { forgetPublication, publicationState } = await import(path) as { forgetPublication: () => void; publicationState: () => { revision: number; hash: string | null } };
  const before = publicationState();
  await col.settings().deleteMany({ _id: 'economie' });
  forgetPublication();
  await stack.backoffice.publication.service.reconcile();
  assert.equal(publicationState().hash, before.hash);
  assert.ok(publicationState().revision > before.revision);
  const again = publicationState().revision;
  await stack.backoffice.publication.service.reconcile();
  assert.equal(publicationState().revision, again, 'rien à renvoyer : aucune révision de plus');
});
