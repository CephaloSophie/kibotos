/**
 * Les parcours de bout en bout, dans un vrai Chrome : `npm run e2e`.
 *
 * Les deux interfaces sont compilées dans un dossier temporaire, puis servies
 * par de vrais serveurs sur des bases jetables. Chrome doit être installé.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { abort, log, ok } from './lib/console.mjs';
import { runAll } from './lib/tasks.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = mkdtempSync(path.join(os.tmpdir(), 'kibotos-e2e-'));
process.on('exit', () => rmSync(OUT, { recursive: true, force: true }));

const web = path.join(OUT, 'web');
const backoffice = path.join(OUT, 'backoffice');

log('Compilation des deux interfaces…');
const builds = await runAll([
  { label: 'Web et vitrine', command: 'npx', args: ['--no-install', 'vite', 'build', '--outDir', web, '--emptyOutDir'], cwd: path.join(ROOT, 'client') },
  { label: 'Back-office', command: 'npx', args: ['--no-install', 'ng', 'build', '--output-path', backoffice], cwd: path.join(ROOT, 'backoffice/front') },
], ({ label, ok: built, output }) => { if (!built) abort(`${label} : compilation impossible`, output); });
ok(`${builds.length} interfaces compilées`);

// Le serveur du back-office est en TypeScript : tsx le lit sans le compiler.
const tsx = createRequire(path.join(ROOT, 'backoffice/server/package.json')).resolve('tsx');
const { status } = spawnSync(process.execPath, ['--import', pathToFileURL(tsx).href, '--test', '--test-concurrency=2', 'e2e/*.test.mjs'], {
  cwd: ROOT,
  stdio: 'inherit',
  env: { ...process.env, KIBOTOS_CLIENT_DIST: web, BACKOFFICE_FRONT_DIST: path.join(backoffice, 'browser') },
});
process.exitCode = status ?? 1;
