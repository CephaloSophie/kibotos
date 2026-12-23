#!/usr/bin/env node
/**
 * Lance le back-office : `npm run backoffice` (PM2 fait de même).
 * Installe ce qui manque, recompile ce qui a changé, puis sert l'API et
 * l'interface sur le même port. Kibôtos peut être arrêté : le back-office
 * démarre quand même, et ce qui dépend de lui le dit.
 *
 *   npm run backoffice:dev → l'environnement dev, rechargement à chaud
 *                            (API sur 4240, interface sur http://127.0.0.1:4250)
 */
import path from 'node:path';
import { loadEnvironment, ROOT } from '../server/src/core/config/environment.js';
import { buildIfStale, installIfMissing } from './lib/build.mjs';
import { abort } from './lib/console.mjs';
import { ProcessGroup } from './lib/processes.mjs';

const DEV = process.argv.includes('--dev');
const SERVER = path.join(ROOT, 'backoffice/server');
const FRONT = path.join(ROOT, 'backoffice/front');

if (DEV) process.env.KIBOTOS_ENV ||= 'dev';
try {
  loadEnvironment();
} catch (err) {
  abort(err.message);
}

const group = new ProcessGroup(ROOT);
if (DEV) {
  [SERVER, FRONT].forEach(installIfMissing);
  group.start('npm', ['run', 'dev'], { cwd: SERVER });
  group.start('npm', ['start'], { cwd: FRONT });
} else {
  // En ligne, seul le résultat compilé arrive : il n'y a rien à reconstruire.
  if (process.env.BACKOFFICE_PREBUILT !== '1') {
    buildIfStale({
      name: 'serveur du back-office', cwd: SERVER, outputs: ['dist/main.js'],
      sources: ['src', 'package.json', 'package-lock.json', 'tsconfig.json', 'tsconfig.build.json'],
    });
    buildIfStale({
      name: 'interface du back-office', cwd: FRONT, outputs: ['dist/browser/index.html'],
      sources: ['src', 'public', 'package.json', 'package-lock.json', 'angular.json', 'tsconfig.json', 'tsconfig.app.json'],
    });
  }
  group.start(process.execPath, ['dist/main.js'], { cwd: SERVER });
}
