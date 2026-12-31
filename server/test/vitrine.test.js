import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { startServer } from './helpers.js';

/*
 * La vitrine : à « / », le visiteur sans session voit le classeur de
 * présentation, celui qui a une session voit sa collection. Un faux front
 * compilé (trois pages marquées) suffit : on vérifie quelle page part.
 */

let app;
let dist;

before(async () => {
  dist = await mkdtemp(path.join(os.tmpdir(), 'kibotos-dist-'));
  await writeFile(path.join(dist, 'index.html'), '<!DOCTYPE html><title>application</title>');
  await writeFile(path.join(dist, 'vitrine.html'), '<!DOCTYPE html><title>vitrine</title>');
  await writeFile(path.join(dist, 'supprimer-mon-compte.html'), '<!DOCTYPE html><title>suppression</title>');
  process.env.KIBOTOS_CLIENT_DIST = dist;
  app = await startServer();
});

after(async () => {
  await app?.stop();
  delete process.env.KIBOTOS_CLIENT_DIST;
  await rm(dist, { recursive: true, force: true });
});

describe('vitrine', () => {
  it('sert la vitrine à « / » sans session, sans cache et selon le cookie', async () => {
    const res = await app.client().get('/');
    assert.equal(res.status, 200);
    assert.match(res.text, /<title>vitrine<\/title>/);
    assert.equal(res.headers.get('cache-control'), 'no-cache');
    assert.match(res.headers.get('vary') ?? '', /Cookie/i);
  });

  it('sert l\'application à « / » avec une session', async () => {
    const { client } = await app.makeUser('vitrine-alice');
    const res = await client.get('/');
    assert.equal(res.status, 200);
    assert.match(res.text, /<title>application<\/title>/);
  });

  it('sert la vitrine à « / » quand le cookie ne correspond à aucune session', async () => {
    const c = app.client();
    c.cookie = 'kibotos_session=jeton-inconnu';
    const res = await c.get('/');
    assert.match(res.text, /<title>vitrine<\/title>/);
  });

  it('sert toujours la vitrine à /decouvrir, session ou non', async () => {
    const { client } = await app.makeUser('vitrine-bob');
    assert.match((await client.get('/decouvrir')).text, /<title>vitrine<\/title>/);
    assert.match((await app.client().get('/decouvrir?suite=%2Fcollection')).text, /<title>vitrine<\/title>/);
  });

  it('laisse les autres adresses à l\'application, sans page d\'administration', async () => {
    assert.match((await app.client().get('/collection')).text, /<title>application<\/title>/);
    assert.match((await app.client().get('/admin')).text, /<title>application<\/title>/);
  });

  it('donne la page de suppression de compte sans session, sans extension', async () => {
    const res = await app.client().get('/supprimer-mon-compte');
    assert.match(res.text, /<title>suppression<\/title>/);
    assert.equal(res.headers.get('cache-control'), 'no-cache');
  });

  it('ne garde pas les pages HTML en cache', async () => {
    const res = await app.client().get('/vitrine.html');
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-cache');
  });
});
