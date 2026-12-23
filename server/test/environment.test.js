import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { ENVIRONMENTS, environmentProblems, profileOf, ROOT } from '../src/core/config/environment.js';

/** L'environnement tel qu'un processus neuf le charge, avec les variables données. */
function load(env) {
  const script = `
    import { loadEnvironment } from './server/src/core/config/environment.js';
    try { console.log(JSON.stringify({ name: loadEnvironment(), db: process.env.MONGO_DB, port: process.env.PORT })); }
    catch (err) { console.log(JSON.stringify({ refused: err.message })); }`;
  const { PATH } = process.env;
  const { stdout } = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: ROOT, env: { PATH, ...env }, encoding: 'utf8' });
  return JSON.parse(stdout);
}

describe('Environnements', () => {
  it('chaque profil passe ses propres contrôles', () => {
    for (const name of ENVIRONMENTS) assert.deepEqual(environmentProblems(name, profileOf(name)), [], name);
  });

  it('deux environnements ne partagent ni port, ni base, sauf le back-office de prod et de local', () => {
    const profiles = ENVIRONMENTS.map(profileOf);
    for (const key of ['PORT', 'MONGO_DB', 'BACKOFFICE_PORT', 'KIBOTOS_SERVICE_URL']) {
      assert.equal(new Set(profiles.map((p) => p[key])).size, ENVIRONMENTS.length, key);
    }
  });

  it('le canal de service d\'un profil est le port de Kibôtos + 10', () => {
    for (const name of ENVIRONMENTS) {
      const { PORT, KIBOTOS_SERVICE_URL } = profileOf(name);
      assert.equal(KIBOTOS_SERVICE_URL, `http://127.0.0.1:${Number(PORT) + 10}`, name);
    }
  });

  it('un environnement de travail refuse la vraie base, quelle que soit la façon de la donner', () => {
    for (const name of ['dev', 'test', 'recette']) {
      assert.match(load({ KIBOTOS_ENV: name, MONGO_DB: 'pokedex' }).refused, /n'est pas une base de/);
      assert.match(load({ KIBOTOS_ENV: name, MONGO_DB: 'kibotos' }).refused, /n'est pas une base de/);
    }
  });

  it('la production refuse une base de travail et un cookie sans HTTPS', () => {
    const prod = profileOf('prod');
    assert.equal(environmentProblems('prod', { ...prod, MONGO_DB: 'kibotos_recette' }).length, 1);
    assert.equal(environmentProblems('prod', { ...prod, KIBOTOS_COOKIE_SECURE: '' }).length, 1);
  });

  it('un nom inconnu est refusé ; une variable du shell l\'emporte sur le profil', () => {
    assert.match(load({ KIBOTOS_ENV: 'production' }).refused, /inconnu/);
    assert.deepEqual(load({ KIBOTOS_ENV: 'test', PORT: '4999' }), { name: 'test', db: 'pokedex_test', port: '4999' });
  });
});
