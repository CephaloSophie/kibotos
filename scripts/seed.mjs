#!/usr/bin/env node
/**
 * Importe au catalogue (publiées) les séries JSON présentes dans data/.
 * Les listes de favoris de départ sont créées avec chaque compte.
 * Usage : node scripts/seed.mjs [fichier.json ...] [--replace]
 */
import { readFile, readdir } from 'node:fs/promises';
// Charge .env s'il existe (Node >= 20.6).
try { process.loadEnvFile(new URL('../.env', import.meta.url)); } catch { /* optionnel */ }
import path from 'node:path';
const { connect, close } = await import('../server/src/db.js');
const { importSeries } = await import('../server/src/import.js');
const { ensureDefaultCategory } = await import('../server/src/migrate-multiuser.js');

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
// Les séries de data/ entrent au catalogue, publiées, dans la catégorie par défaut.
const category = await ensureDefaultCategory();

for (const file of files) {
  try {
    const payload = JSON.parse(await readFile(file, 'utf8'));
    const result = await importSeries(payload, null, mode, { ownerId: null, categoryId: category._id, status: 'published' });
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

await close();
console.log('Terminé.');
