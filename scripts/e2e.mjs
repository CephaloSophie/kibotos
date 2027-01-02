/**
 * Les parcours de bout en bout, dans un vrai Chrome : `npm run e2e`, ou
 * `npm run e2e -- backoffice vitrine` pour ceux de ces fichiers seulement.
 *
 * Les deux interfaces sont compilées dans un dossier temporaire, puis servies
 * par de vrais serveurs sur des bases jetables. Chrome doit être installé.
 */
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { abort, fail, log, ok } from './lib/console.mjs';
import { runAll } from './lib/tasks.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = mkdtempSync(path.join(os.tmpdir(), 'kibotos-e2e-'));
process.on('exit', () => rmSync(OUT, { recursive: true, force: true }));

const wanted = process.argv.slice(2);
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
const env = { ...process.env, KIBOTOS_CLIENT_DIST: web, BACKOFFICE_FRONT_DIST: path.join(backoffice, 'browser') };
const files = readdirSync(path.join(ROOT, 'e2e')).filter((name) => name.endsWith('.test.mjs'))
  .filter((name) => !wanted.length || wanted.includes(name.replace('.test.mjs', '')));
if (!files.length) abort(`Aucun parcours de ce nom dans e2e/ : ${wanted.join(', ')}`);

// Un lanceur par fichier : la base jetable porte son numéro. Partagée, le
// premier parcours fini la viderait sous les pieds de l'autre.
const results = await runAll(files.map((name) => ({
  command: process.execPath, args: ['--import', pathToFileURL(tsx).href, '--test', '--test-reporter=spec', `e2e/${name}`], cwd: ROOT, env,
})), ({ output }) => console.log(output.trimEnd()));

const passed = results.length > 0 && results.every((r) => r.ok);
(passed ? ok : fail)(`${results.filter((r) => r.ok).length} fichiers de parcours réussis sur ${files.length}`);
process.exitCode = passed ? 0 : 1;
