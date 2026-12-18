// Copie le moteur de lecture (Tesseract.js) de node_modules dans www/vendor/,
// pour qu'il soit servi par Kibôtos et embarqué dans l'APK : rien n'est chargé
// d'ailleurs. À relancer après une mise à jour : node tools/vendor.mjs
// Seule la variante LSTM est gardée (avec et sans SIMD) : le lecteur n'utilise
// que le moteur LSTM, et les autres variantes doubleraient le poids.
// Les données de langue sont décompressées : le paquet Android décompresse tout
// fichier « .gz » et lui retire son extension, et le moteur, qui demandait
// « eng.traineddata.gz », recevait un 404 dans l'APK. Le lecteur dit donc
// gzip: false, partout.
import { copyFileSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
// Résolus comme Node le ferait : tesseract.js-core peut être rangé sous tesseract.js.
const depuisApp = createRequire(path.join(ICI, '../package.json'));
const depuisTesseract = createRequire(depuisApp.resolve('tesseract.js/package.json'));
const DOSSIERS = {
  'tesseract.js': path.dirname(depuisApp.resolve('tesseract.js/package.json')),
  'tesseract.js-core': path.dirname(depuisTesseract.resolve('tesseract.js-core/package.json')),
  '@tesseract.js-data/eng': path.dirname(depuisApp.resolve('@tesseract.js-data/eng/package.json')),
};
const chemin = (source) => {
  const paquet = Object.keys(DOSSIERS).find((p) => source.startsWith(`${p}/`));
  return path.join(DOSSIERS[paquet], source.slice(paquet.length + 1));
};
const CIBLE = path.join(ICI, '../www/vendor/tesseract');

const FICHIERS = [
  ['tesseract.js/dist/tesseract.min.js', 'tesseract.min.js'],
  ['tesseract.js/dist/worker.min.js', 'worker.min.js'],
  ['tesseract.js/LICENSE.md', 'LICENSE-tesseract.js.md'],
  ['tesseract.js-core/tesseract-core-simd-lstm.js', 'tesseract-core-simd-lstm.js'],
  ['tesseract.js-core/tesseract-core-simd-lstm.wasm', 'tesseract-core-simd-lstm.wasm'],
  ['tesseract.js-core/tesseract-core-lstm.js', 'tesseract-core-lstm.js'],
  ['tesseract.js-core/tesseract-core-lstm.wasm', 'tesseract-core-lstm.wasm'],
  ['tesseract.js-core/LICENSE', 'LICENSE-tesseract.js-core'],
  ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'eng.traineddata'],
];

rmSync(CIBLE, { recursive: true, force: true });
mkdirSync(CIBLE, { recursive: true });
let total = 0;
for (const [source, nom] of FICHIERS) {
  const de = chemin(source), vers = path.join(CIBLE, nom);
  if (source.endsWith('.gz') && !nom.endsWith('.gz')) writeFileSync(vers, gunzipSync(readFileSync(de)));
  else copyFileSync(de, vers);
  total += statSync(vers).size;
}
const versions = Object.entries(DOSSIERS)
  .map(([p, d]) => `${p} ${JSON.parse(readFileSync(path.join(d, 'package.json'), 'utf8')).version}`);
console.log(`${FICHIERS.length} fichiers, ${(total / 1048576).toFixed(1)} Mo → www/vendor/tesseract (${versions.join(', ')})`);
