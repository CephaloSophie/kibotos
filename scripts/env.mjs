#!/usr/bin/env node
/**
 * Dit où l'on est : l'environnement choisi, sa base, ses ports, et d'où vient
 * chaque réglage. Les secrets sont masqués ; rien n'est ouvert ni modifié.
 *
 *   npm run env                 l'environnement courant
 *   KIBOTOS_ENV=test npm run env
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { environmentProblems, profileOf, ROOT } from '../server/src/core/config/environment.js';
import { fail, ok, warn } from './lib/console.mjs';

const SECRET = /KEY|SECRET|PASSWORD/;
const masked = (key, value) => (SECRET.test(key) ? (value ? '•••••' : '(vide)') : value.replace(/\/\/[^@/]*@/, '//…@'));

const file = path.join(ROOT, '.env');
const machine = existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
const name = process.env.KIBOTOS_ENV || machine.KIBOTOS_ENV || 'local';
const profile = profileOf(name);

const rows = [...new Set([...Object.keys(profile), ...Object.keys(machine)])].sort().map((key) => {
  const [value, origin] = process.env[key] !== undefined ? [process.env[key], 'shell']
    : profile[key] !== undefined ? [profile[key], `config/environments/${name}.env`]
      : [machine[key], '.env'];
  return { key, value, origin };
});

console.log(`\nEnvironnement « ${name} »\n`);
const width = Math.max(...rows.map((row) => row.key.length));
for (const { key, value, origin } of rows) console.log(`  ${key.padEnd(width)}  ${masked(key, value).padEnd(38)}  ${origin}`);
console.log('');

for (const key of Object.keys(machine)) {
  if (name === 'local' && profile[key] !== undefined && profile[key] !== machine[key]) {
    warn(`${key}=${masked(key, machine[key])} du .env est ignoré : le profil « ${name} » l'emporte.`);
  }
}
const problems = environmentProblems(name, Object.fromEntries(rows.map((row) => [row.key, row.value])));
problems.forEach((problem) => fail(problem));
if (problems.length) process.exitCode = 1;
else ok('Prêt à démarrer');
