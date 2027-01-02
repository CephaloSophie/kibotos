#!/usr/bin/env node
/**
 * Une dépendance a-t-elle une faille connue ? `npm run deps:check` interroge
 * npm pour les cinq applications, outils de compilation compris.
 *
 * Hors de `npm run check` : la réponse change sans que le code change. GitHub le
 * lance chaque semaine (.github/workflows/dependances.yml).
 */
import path from 'node:path';
import { ROOT } from '../server/src/core/config/environment.js';
import { fail, ok } from './lib/console.mjs';
import { runAll } from './lib/tasks.mjs';

const APPLICATIONS = ['.', 'client', 'backoffice/server', 'backoffice/front', 'mobile/app'];

const results = await runAll(
  APPLICATIONS.map((dir) => ({ name: dir, command: 'npm', args: ['audit', '--audit-level=low'], cwd: path.join(ROOT, dir) })),
  ({ ok: clean, name }) => (clean ? ok : fail)(name === '.' ? 'serveur de Kibôtos' : name),
  APPLICATIONS.length,
);

const faulty = results.filter((result) => !result.ok);
for (const { name, output } of faulty) console.error(`\n── ${name}\n${output.trim()}`);
process.exitCode = faulty.length ? 1 : 0;
