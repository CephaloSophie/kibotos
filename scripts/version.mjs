#!/usr/bin/env node
/**
 * La version de Kibôtos, écrite partout d'un seul coup.
 *
 *   npm run version:set -- 2.0.5   écrit 2.0.5 partout
 *   npm run version:check          dit où la version diverge (code 1 si c'est le cas)
 *
 * La source est le package.json racine : le serveur (/api/health) et le web (au
 * build, par Vite) la prennent là. Les autres endroits en ont une copie : Android
 * exige la sienne dans build.gradle, chaque package.json porte la sienne, et
 * l'application mobile, qui lit celle de son package.json, est réassemblée.
 * Ne pas nommer ce script « version » : npm l'appellerait pendant `npm version`.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ecrire } from '../mobile/app/tools/assembler.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FORMAT = /^(\d{1,3})\.(\d{1,2})\.(\d{1,2})$/;

/** Android refuse d'installer un versionCode plus petit : il croît avec la version. */
const versionCode = (v) => {
  const [, a, b, c] = v.match(FORMAT);
  return Number(a) * 10000 + Number(b) * 100 + Number(c);
};

const json = (fichier, lire, ecrire) => ({
  fichier,
  lire: (texte) => lire(JSON.parse(texte)),
  ecrire: (texte, v) => `${JSON.stringify(ecrire(JSON.parse(texte), v), null, 2)}\n`,
});
const paquet = (fichier) => json(fichier, (p) => p.version, (p, v) => ({ ...p, version: v }));
const verrou = (fichier) => json(
  fichier,
  (p) => (p.version === p.packages?.['']?.version ? p.version : `${p.version} / ${p.packages?.['']?.version}`),
  (p, v) => { p.version = v; if (p.packages?.['']) p.packages[''].version = v; return p; },
);
const ligne = (fichier, motif, gabarit) => ({
  fichier,
  lire: (texte) => texte.match(motif)?.[1] ?? null,
  ecrire: (texte, v) => texte.replace(motif, gabarit(v)),
});

const ENDROITS = [
  paquet('package.json'),
  verrou('package-lock.json'),
  paquet('client/package.json'),
  verrou('client/package-lock.json'),
  ...['backoffice/server', 'backoffice/front'].flatMap((d) => [paquet(`${d}/package.json`), verrou(`${d}/package-lock.json`)]),
  paquet('mobile/app/package.json'),
  verrou('mobile/app/package-lock.json'),
  ligne('mobile/app/android/app/build.gradle', /versionName "([^"]*)"/, (v) => `versionName "${v}"`),
  {
    fichier: 'mobile/app/android/app/build.gradle',
    nom: 'versionCode',
    lire: (texte) => texte.match(/versionCode (\d+)/)?.[1] ?? null,
    ecrire: (texte, v) => texte.replace(/versionCode \d+/, `versionCode ${versionCode(v)}`),
    attendu: (v) => String(versionCode(v)),
  },
];

const lireTout = () => ENDROITS.map((e) => {
  const chemin = path.join(RACINE, e.fichier);
  if (!existsSync(chemin)) return { ...e, absent: true };
  return { ...e, valeur: e.lire(readFileSync(chemin, 'utf8')) };
});

const etiquette = (e) => (e.nom ? `${e.fichier} (${e.nom})` : e.fichier);

const [arg] = process.argv.slice(2);

if (!arg || arg === '--check') {
  const source = JSON.parse(readFileSync(path.join(RACINE, 'package.json'), 'utf8')).version;
  let ecarts = 0;
  for (const e of lireTout()) {
    if (e.absent) { console.log(`  –  ${etiquette(e)} : absent`); continue; }
    const attendu = e.attendu ? e.attendu(source) : source;
    const ok = e.valeur === attendu;
    if (!ok) ecarts += 1;
    console.log(`  ${ok ? '✔' : '✘'}  ${etiquette(e)} : ${e.valeur ?? 'introuvable'}${ok ? '' : ` (attendu ${attendu})`}`);
  }
  console.log(ecarts ? `\n${ecarts} endroit(s) ne sont pas en ${source} : npm run version:set -- ${source}` : `\nKibôtos ${source}, partout.`);
  process.exit(ecarts ? 1 : 0);
}

if (!FORMAT.test(arg)) {
  console.error(`Version refusée : « ${arg} ». Attendu : majeure.mineure.correctif, par exemple 2.0.5.`);
  process.exit(1);
}

for (const e of lireTout()) {
  if (e.absent) { console.log(`  –  ${etiquette(e)} : absent, ignoré`); continue; }
  const chemin = path.join(RACINE, e.fichier);
  const texte = readFileSync(chemin, 'utf8');
  if (e.valeur === null) { console.error(`  ✘  ${etiquette(e)} : motif introuvable`); process.exitCode = 1; continue; }
  writeFileSync(chemin, e.ecrire(texte, arg));
  console.log(`  ✔  ${etiquette(e)} : ${e.valeur} → ${e.attendu ? e.attendu(arg) : arg}`);
}
console.log(`  ✔  mobile/app/www : ${await ecrire()} fichiers réassemblés`);
console.log(`\nKibôtos ${arg}. Reste à reconstruire : le front (npm start le fait), l'APK (npm run mobile:android), et à redémarrer le serveur.`);
