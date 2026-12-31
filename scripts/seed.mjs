#!/usr/bin/env node
/**
 * Importe au catalogue (publiées) les séries JSON présentes dans data/.
 * Les listes de favoris de départ sont créées avec chaque compte.
 * Usage : node scripts/seed.mjs [fichier.json ...] [--replace]
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { loadEnvironment, ROOT } from '../server/src/core/config/environment.js';
import { readArgs } from './lib/args.mjs';

loadEnvironment();
const { connect, close } = await import('../server/src/core/database/connection.js');
const { importSeries } = await import('../server/src/modules/series/services/importSeries.js');
const { ensureDefaultCategory } = await import('../server/src/modules/categories/services/ensureDefaultCategory.js');

const DATA_DIR = path.join(ROOT, 'data');

const { flag, positional } = readArgs();
const mode = flag('--replace') ? 'replace' : 'merge';

async function listFiles() {
  if (positional.length) return positional.map((a) => path.resolve(a));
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
