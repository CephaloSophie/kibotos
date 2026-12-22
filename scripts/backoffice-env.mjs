#!/usr/bin/env node
/**
 * Prépare les .env du back-office, une fois : `npm run backoffice:init`.
 *
 * Kibôtos et le back-office partagent une clé de service ; les clés des stores
 * sont chiffrées avec une clé maîtresse. Les deux sont tirées au hasard ici. Une
 * valeur déjà présente n'est jamais remplacée : changer la clé maîtresse
 * rendrait illisibles les clés de stores déjà enregistrées.
 */
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const KIBOTOS_ENV = path.join(ROOT, '.env');
const BACKOFFICE_ENV = path.join(ROOT, 'backoffice/server/.env');

const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const valueOf = (text, key) => text.match(new RegExp(`^${key}=(.*)$`, 'm'))?.[1].trim() ?? '';

/** Pose `key` si elle manque ; une ligne « CLÉ= » vide est complétée sur place. */
function fill(text, key, value) {
  if (valueOf(text, key)) return text;
  const line = `${key}=${value}`;
  const empty = new RegExp(`^${key}=\\s*$`, 'm');
  if (empty.test(text)) return text.replace(empty, () => line);
  return `${text}${text && !text.endsWith('\n') ? '\n' : ''}${line}\n`;
}

const kibotos = read(KIBOTOS_ENV) || read(path.join(ROOT, '.env.example'));
const backoffice = read(BACKOFFICE_ENV) || read(path.join(ROOT, 'backoffice/server/.env.example'));
const [mine, theirs] = [kibotos, backoffice].map((text) => valueOf(text, 'KIBOTOS_SERVICE_KEY'));
if (mine && theirs && mine !== theirs) {
  console.error('✖ KIBOTOS_SERVICE_KEY diffère entre .env et backoffice/server/.env : mettez la même dans les deux.');
  process.exit(1);
}
const serviceKey = mine || theirs || randomBytes(32).toString('hex');

const written = (file, before, after) => {
  if (before === after && existsSync(file)) return `déjà prêt : ${path.relative(ROOT, file)}`;
  writeFileSync(file, after, { mode: 0o600 });
  chmodSync(file, 0o600);
  return `écrit : ${path.relative(ROOT, file)}`;
};
console.log('✔', written(KIBOTOS_ENV, kibotos, fill(kibotos, 'KIBOTOS_SERVICE_KEY', serviceKey)));
console.log('✔', written(BACKOFFICE_ENV, backoffice, fill(
  fill(backoffice, 'KIBOTOS_SERVICE_KEY', serviceKey), 'BACKOFFICE_MASTER_KEY', randomBytes(32).toString('base64'),
)));
console.log('\nSuite : relancez Kibôtos, puis créez le premier compte de l\'équipe :');
console.log('  BACKOFFICE_ADMIN_PASSWORD=\'…\' npm run backoffice:admin -- --username <identifiant>');
