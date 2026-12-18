import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { startServer } from './helpers.js';

/*
 * Une seule version pour tout Kibôtos : le package.json racine, recopiée par
 * « npm run version:set » là où elle ne peut pas être lue (mobile, Android).
 */

const RACINE = new URL('../../', import.meta.url);
const VERSION = JSON.parse(readFileSync(new URL('package.json', RACINE), 'utf8')).version;
let app;

before(async () => { app = await startServer(); });
after(async () => { await app.stop(); });

describe('version', () => {
  it('est la même partout', () => {
    // Lève si un endroit diverge : le message de l'outil dit lequel.
    execFileSync(process.execPath, ['scripts/version.mjs', '--check'], { cwd: RACINE, stdio: 'pipe' });
  });

  it('est donnée par /health, au web comme au mobile', async () => {
    for (const chemin of ['/api/health', '/api/v1/health']) {
      const res = await app.client().get(chemin);
      assert.equal(res.status, 200);
      assert.equal(res.data.version, VERSION, chemin);
    }
  });
});
