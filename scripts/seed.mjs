#!/usr/bin/env node
/**
 * Importe en base les fichiers JSON de séries présents dans data/.
 * Usage : node scripts/seed.mjs [fichier.json ...] [--replace]
 */
import { readFile, readdir } from 'node:fs/promises';
// Charge .env s'il existe (Node >= 20.6).
try { process.loadEnvFile(new URL('../.env', import.meta.url)); } catch { /* optionnel */ }
import path from 'node:path';
import { connect, close, col } from '../server/src/db.js';
import { importSeries } from '../server/src/import.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');

const mode = process.argv.includes('--replace') ? 'replace' : 'merge';
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));

async function listFiles() {
  if (args.length) return args.map((a) => path.resolve(a));
  const entries = await readdir(DATA_DIR).catch(() => []);
  return entries.filter((f) => f.endsWith('.json')).sort().map((f) => path.join(DATA_DIR, f));
}

const files = await listFiles();
if (!files.length) {
  console.log('Aucun JSON dans data/ — rien à importer.');
  process.exit(0);
}

await connect();

for (const file of files) {
  try {
    const payload = JSON.parse(await readFile(file, 'utf8'));
    const result = await importSeries(payload, null, mode);
    console.log(
      `✔ ${path.basename(file)} → ${result.series.name} (${result.series.setNumber}) : ` +
      `${result.cardsImported} cartes${result.created ? ' [créée]' : ' [mise à jour]'}`,
    );
    if (result.imagesMissing.length) {
      console.log(`  ⚠ visuels absents : ${result.imagesMissing.slice(0, 8).join(', ')}${result.imagesMissing.length > 8 ? '…' : ''}`);
    }
  } catch (err) {
    console.error(`✖ ${path.basename(file)} : ${err.message}`);
  }
}

// Quelques listes de favoris pour démarrer, si aucune n'existe encore.
if ((await col.favorites().countDocuments({})) === 0) {
  await col.favorites().insertMany([
    { name: 'Coup de cœur', color: '#f43f5e', emoji: '❤️', order: 0, createdAt: new Date() },
    { name: 'À échanger', color: '#f59e0b', emoji: '🔁', order: 1, createdAt: new Date() },
    { name: 'Pièces maîtresses', color: '#8b5cf6', emoji: '💎', order: 2, createdAt: new Date() },
  ]);
  console.log('✔ 3 listes de favoris créées');
}

await close();
console.log('Terminé.');
