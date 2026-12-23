/**
 * Les tests du serveur : `npm test`, ou `npm test -- server/test/api.test.js`.
 *
 * Trois lanceurs à la fois, chacun sur sa base jetable : les fichiers d'un même
 * lanceur partagent la sienne et passent un par un (server/test/helpers.js).
 */
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readArgs } from './lib/args.mjs';
import { fail, ok } from './lib/console.mjs';
import { runAll } from './lib/tasks.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LAUNCHERS = 3;

const { positional } = readArgs();
const files = positional.length
  ? positional
  : readdirSync(path.join(ROOT, 'server/test')).filter((name) => name.endsWith('.test.js')).map((name) => `server/test/${name}`);

const groups = Array.from({ length: LAUNCHERS }, (_, g) => files.filter((_file, i) => i % LAUNCHERS === g)).filter((g) => g.length);
const totals = { tests: 0, pass: 0, fail: 0 };

const results = await runAll(groups.map((group) => ({
  command: process.execPath, args: ['--test', '--test-concurrency=1', '--test-reporter=spec', ...group], cwd: ROOT,
})), ({ output }) => {
  for (const key of Object.keys(totals)) totals[key] += Number(output.match(new RegExp(`^ℹ ${key} (\\d+)`, 'm'))?.[1] ?? 0);
  console.log(output.replace(/^ℹ .*\n?/gm, '').trimEnd());
}, LAUNCHERS);

const passed = results.every((r) => r.ok) && totals.tests > 0;
(passed ? ok : fail)(`${totals.pass} tests réussis sur ${totals.tests}`);
process.exitCode = passed ? 0 : 1;
