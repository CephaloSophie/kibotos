// Le serveur que l'application installée joint d'elle-même (src/noyau/config.js) :
//   npm run mobile:serveur -- http://217.160.186.25:4300
//   npm run mobile:serveur                 affiche l'adresse actuelle
//   npm run mobile:serveur -- --aucun      l'application demandera l'adresse
// Puis : npm run mobile:android. Un serveur choisi dans l'application
// (« Changer de serveur ») garde la priorité sur celui-ci.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ecrire } from './assembler.mjs';

const CONFIG = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/noyau/config.js');
const MOTIF = /const SERVEUR_PAR_DEFAUT = '([^']*)';/;
const texte = readFileSync(CONFIG, 'utf8');
const actuel = texte.match(MOTIF)?.[1];
if (actuel === undefined) { console.error('SERVEUR_PAR_DEFAUT introuvable dans src/noyau/config.js'); process.exit(1); }

const [arg] = process.argv.slice(2);
if (!arg) { console.log(actuel || '(aucun : l’application demande l’adresse)'); process.exit(0); }

let adresse = '';
if (arg !== '--aucun') {
  let url;
  try { url = new URL(arg); } catch { url = null; }
  if (!url || !/^https?:$/.test(url.protocol) || url.pathname !== '/' || url.search || url.hash || url.username) {
    console.error(`Adresse refusée : « ${arg} ». Attendu : http(s)://hôte[:port], sans chemin.`);
    process.exit(1);
  }
  adresse = url.origin;
}
writeFileSync(CONFIG, texte.replace(MOTIF, `const SERVEUR_PAR_DEFAUT = '${adresse}';`));
await ecrire();
console.log(`Serveur de l’application : ${adresse || '(aucun)'}${actuel && actuel !== adresse ? ` (avant : ${actuel})` : ''}`);
