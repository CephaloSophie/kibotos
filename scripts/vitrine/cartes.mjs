/*
 * Les cartes posées dans le classeur de la vitrine : les visuels HD, réduits à
 * la taille d'une pochette agrandie, et leur liste. À relancer seulement quand
 * on change de cartes : node scripts/vitrine/cartes.mjs --visuels <dossier>
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const SORTIE = fileURLToPath(new URL('../../client/src/vitrine/cartes/', import.meta.url));
const suite = (de, a) => Array.from({ length: a - de + 1 }, (_, i) => String(de + i).padStart(3, '0'));

/* Ce que le classeur montre : deux pages entières de Règne Delta, une du 30ᵉ, et l'éventail de la couverture. */
const CHOIX = [
  { dossier: 'me06', prefixe: 'delta', total: 103, numeros: [...suite(100, 117), '138', '141'] },
  { dossier: '30th', prefixe: 'anniv', total: 128, numeros: [...suite(148, 154), '157', '158'] },
];

const { values } = parseArgs({ options: { visuels: { type: 'string' } } });
if (!values.visuels) throw new Error('Dites où sont les visuels : --visuels <dossier>');

rmSync(path.join(SORTIE, 'img'), { recursive: true, force: true });
mkdirSync(path.join(SORTIE, 'img'), { recursive: true });
const lignes = [];
for (const { dossier, prefixe, total, numeros } of CHOIX) {
  const { cards } = JSON.parse(readFileSync(path.join(values.visuels, `${dossier}.json`), 'utf8'));
  for (const numero of numeros) {
    const carte = cards.find((c) => c.localId === numero);
    const fichier = `${prefixe}-${numero}.webp`;
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(values.visuels, dossier, `${numero}.webp`), '-vf', 'scale=480:-2:flags=lanczos', '-quality', '80', path.join(SORTIE, 'img', fichier)]);
    lignes.push({ cle: `${prefixe}-${numero}`, numero: `${numero}/${total}`, nom: carte.name.replaceAll('\u2011', '-') });
  }
}

const identifiant = (cle) => cle.replace('-', '');
writeFileSync(path.join(SORTIE, 'index.js'), `/* Écrit par scripts/vitrine/cartes.mjs : ne pas modifier à la main. */
${lignes.map(({ cle }) => `import ${identifiant(cle)} from './img/${cle}.webp';`).join('\n')}

/** Les vraies cartes posées dans le classeur : leur visuel, leur nom, leur numéro imprimé. */
export const CARTES = {
${lignes.map(({ cle, numero, nom }) => `  '${cle}': { image: ${identifiant(cle)}, nom: ${JSON.stringify(nom).replaceAll("'", '\u2019').replaceAll('"', "'")}, numero: '${numero}' },`).join('\n')}
};
`);
console.log(`${lignes.length} cartes dans ${path.relative(process.cwd(), SORTIE)}`);
