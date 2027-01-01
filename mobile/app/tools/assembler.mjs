/**
 * Assemble l'application mobile : les modules de mobile/app/src/ deviennent
 * les fichiers de mobile/app/www/, que le serveur et l'APK servent tels quels.
 *
 *   npm run mobile:assemble                  écrit www/
 *   npm run mobile:assemble -- --suivre      recommence à chaque modification
 *   npm run mobile:assemble -- --verifier    échoue si www/ n'est pas à jour
 *
 * www/ est versionné : cloner, servir ou construire l'APK ne demande rien de plus.
 * `npm run check` vérifie qu'il correspond aux sources.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, context } from 'esbuild';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(APP, 'src');
const WWW = path.join(APP, 'www');

/** Un fichier de parties/ donne un fichier de kb/ ; un dossier qui a un index.js n'en donne qu'un. */
function parties(dossier = '') {
  const ici = path.join(SRC, 'parties', dossier);
  return readdirSync(ici, { withFileTypes: true }).flatMap((e) => {
    const nom = path.posix.join(dossier, e.name);
    if (e.isDirectory()) return existsSync(path.join(ici, e.name, 'index.js')) ? [[`kb/${nom}`, `parties/${nom}/index.js`]] : parties(nom);
    return e.name.endsWith('.js') ? [[`kb/${nom.slice(0, -3)}`, `parties/${nom}`]] : [];
  });
}

const themes = () => readdirSync(path.join(SRC, 'themes')).flatMap((id) => [
  [`themes/${id}/app`, `themes/${id}/index.js`],
  [`themes/${id}/analyse`, `themes/${id}/analyse.js`],
]);

const options = () => ({
  entryPoints: Object.fromEntries([['kb/kb', 'noyau/index.js'], ...parties(), ...themes()]),
  absWorkingDir: SRC,
  outdir: WWW,
  bundle: true,
  format: 'iife',
  target: 'es2020',
  charset: 'utf8',
  logLevel: 'warning',
  banner: { js: '/* Assemblé depuis mobile/app/src/ par npm run mobile:assemble : ne pas modifier ici. */' },
});

/** Ce que www/ devrait contenir, sans rien écrire : [chemin, texte]. */
export async function assembler() {
  const { outputFiles } = await build({ ...options(), write: false });
  return outputFiles.map((f) => [f.path, f.text]);
}

/** Les fichiers de www/ qui ne correspondent plus aux sources. */
export async function perimes() {
  const fichiers = await assembler();
  return fichiers.filter(([f, texte]) => !existsSync(f) || readFileSync(f, 'utf8') !== texte).map(([f]) => path.relative(WWW, f));
}

export async function ecrire() {
  const fichiers = await assembler();
  for (const [f, texte] of fichiers) {
    mkdirSync(path.dirname(f), { recursive: true });
    writeFileSync(f, texte);
  }
  return fichiers.length;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--verifier')) {
    const vieux = await perimes();
    if (vieux.length) {
      console.error(`${vieux.join(', ')} : à réassembler, npm run mobile:assemble`);
      process.exitCode = 1;
    } else console.log('mobile/app/www correspond à mobile/app/src');
  } else if (process.argv.includes('--suivre')) {
    const suivi = await context({ ...options(), logLevel: 'info' });
    await suivi.watch();
  } else console.log(`${await ecrire()} fichiers assemblés dans mobile/app/www`);
}
