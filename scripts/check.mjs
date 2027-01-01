/**
 * Tout ce qui doit être vrai avant d'envoyer du code : `npm run check`.
 *
 *   npm run check                 tout
 *   npm run check -- --rapide     sans MongoDB ni compilation
 *   npm run check -- lint api     seulement ces étapes
 *
 * Rien n'est écrit dans le projet : les compilations vont dans un dossier
 * temporaire, les tests sur des bases jetables. L'intégration continue
 * (.github/workflows/ci.yml) lance cette même commande.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readArgs } from './lib/args.mjs';
import { abort, fail, ok } from './lib/console.mjs';
import { runAll } from './lib/tasks.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = mkdtempSync(path.join(os.tmpdir(), 'kibotos-check-'));
process.on('exit', () => rmSync(OUT, { recursive: true, force: true }));

const at = (dir) => path.join(ROOT, dir);
const node = (...args) => ({ command: process.execPath, args, cwd: ROOT });
const npm = (dir, ...args) => ({ command: 'npm', args: ['--silent', ...args], cwd: at(dir) });
const npx = (dir, ...args) => ({ command: 'npx', args: ['--no-install', ...args], cwd: at(dir) });

/** `heavy` : compile, ou demande MongoDB. Les plus longues d'abord, pour finir ensemble. */
const STEPS = [
  { name: 'api', label: 'Tests du serveur de Kibôtos', heavy: true, ...node('scripts/test.mjs') },
  { name: 'backoffice', label: 'Tests du serveur du back-office', heavy: true, ...npm('backoffice/server', 'test') },
  { name: 'build-backoffice', label: 'Interface du back-office compilée', heavy: true, ...npx('backoffice/front', 'ng', 'build', '--output-path', path.join(OUT, 'backoffice')) },
  { name: 'build-web', label: 'Web et vitrine compilés', heavy: true, ...npx('client', 'vite', 'build', '--outDir', path.join(OUT, 'web'), '--emptyOutDir') },
  { name: 'lint', label: 'Règles de code', ...npm('.', 'run', 'lint') },
  { name: 'types-front', label: 'Types de l’interface du back-office', ...npm('backoffice/front', 'run', 'typecheck') },
  { name: 'architecture', label: 'Frontières entre modules', ...npm('.', 'run', 'architecture') },
  { name: 'types-serveur', label: 'Types du serveur du back-office', ...npm('backoffice/server', 'run', 'typecheck') },
  { name: 'web', label: 'Tests du web et de la vitrine', ...npm('client', 'test') },
  { name: 'mobile', label: 'Application mobile assemblée', ...node('mobile/app/tools/assembler.mjs', '--verifier') },
  { name: 'navigation', label: 'Tests de l’interface du back-office', ...npm('backoffice/front', 'test') },
  { name: 'contraste-studio', label: 'Contrastes du modèle Studio', ...node('client/src/templates/check-contrast.mjs', 'studio') },
  { name: 'contraste-atelier', label: 'Contrastes du modèle Atelier', ...node('client/src/templates/check-contrast.mjs', 'atelier') },
  { name: 'docs', label: 'Fichiers cités par la documentation', ...node('scripts/docs.mjs') },
  { name: 'licences', label: 'Licences des dépendances distribuées', ...npm('.', 'run', 'licences:check') },
  { name: 'version', label: 'Version identique partout', ...npm('.', 'run', 'version:check') },
];

const { flag, positional } = readArgs();
const unknown = positional.filter((name) => !STEPS.some((step) => step.name === name));
if (unknown.length) abort(`Étape inconnue : ${unknown.join(', ')}`, `Étapes : ${STEPS.map((s) => s.name).join(', ')}`);

const steps = STEPS.filter((step) => (positional.length ? positional.includes(step.name) : !(step.heavy && flag('--rapide'))));
const started = Date.now();
const results = await runAll(steps, (step) => (step.ok ? ok : fail)(`${step.label} (${step.seconds.toFixed(1)} s)`));

const failed = results.filter((step) => !step.ok);
for (const step of failed) console.error(`\n── ${step.label} · npm run check -- ${step.name}\n${step.output.trim()}`);
const seconds = Math.round((Date.now() - started) / 1000);
console.log('');
if (failed.length) fail(`${failed.length} étape(s) en échec sur ${results.length}, en ${seconds} s`);
else ok(`${results.length} étapes réussies en ${seconds} s`);
process.exitCode = failed.length ? 1 : 0;
