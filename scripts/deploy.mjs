#!/usr/bin/env node
/**
 * Met en ligne, sur https://kibotos.cephalosophie.com, la branche main telle qu'elle
 * est sur GitHub.
 *
 *   npm run deploy               vérifie, construit, copie, installe, relance, contrôle
 *   npm run deploy -- --essai    construit et montre ce qui serait copié, sans rien changer là-bas
 *   npm run deploy -- --avec-backoffice   Kibôtos et son back-office (processus « kibotos-backoffice »)
 *   npm run deploy -- --sans-backoffice   Kibôtos seul : plus rien n'administre le site
 *
 * Ce qui part est le commit de origin/main, extrait par git archive dans un dossier
 * temporaire et construit là : jamais un fichier modifié, oublié ou non poussé de ce
 * dossier-ci. Le script refuse donc de partir si ce dossier n'est pas exactement
 * origin/main — on saurait mal ce qu'on met en ligne. Le serveur n'a aucun accès à
 * GitHub ; le commit déployé est écrit dans /opt/kibotos/REVISION.
 *
 * Ne touche que /opt/kibotos et les processus PM2 « kibotos » et, s'il est demandé,
 * « kibotos-backoffice » : jamais les autres
 * applications du serveur, ni sa base (la copie initiale est décrite dans
 * deploy/README.md), ni Nginx. Les fichiers ignorés par git (.env, backups/,
 * logs/, storage/, visuels envoyés…) ne sont ni copiés ni effacés là-bas.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOTE = process.env.KIBOTOS_DEPLOY_HOTE || 'root@217.160.186.250';
const DOSSIER = process.env.KIBOTOS_DEPLOY_DOSSIER || '/opt/kibotos';
const DOMAINE = process.env.KIBOTOS_DEPLOY_DOMAINE || 'kibotos.cephalosophie.com';
const BRANCHE = 'main';
const NODE_BIN = '/root/.nvm/versions/node/v24.21.0/bin';
const ESSAI = process.argv.includes('--essai');
const AVEC_BACKOFFICE = process.argv.includes('--avec-backoffice');

const etape = (m) => console.log(`\n› ${m}`);
const echec = (m) => { console.error(`\n✖ ${m}`); process.exit(1); };
const lancer = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { cwd: RACINE, stdio: 'inherit', ...opts });
  if (r.status !== 0) echec(`${cmd} ${args.slice(0, 2).join(' ')}… a échoué (code ${r.status}).`);
  return r;
};
const git = (...args) => {
  const r = spawnSync('git', args, { cwd: RACINE, encoding: 'utf8' });
  if (r.status !== 0) echec(`git ${args[0]} a échoué : ${(r.stderr || '').trim()}`);
  return r.stdout.trim();
};
const distant = (script, opts) => lancer('ssh', ['-o', 'BatchMode=yes', HOTE, `set -e; export PATH=${NODE_BIN}:$PATH; cd ${DOSSIER}; ${script}`], opts);

// Depuis la 2.5.0, l'administration n'est plus dans Kibôtos : la mettre en ligne
// sans le back-office laisserait le site sans administration. On le dit, on ne le devine pas.
if (!ESSAI && !AVEC_BACKOFFICE && !process.argv.includes('--sans-backoffice')) {
  echec('Précisez --avec-backoffice (préparez-le d\'abord : deploy/README.md) ou --sans-backoffice (le site n\'aura plus d\'administration).');
}

/* — Ce qui part : origin/main, et rien d'autre — */
etape(`GitHub : ${BRANCHE}`);
git('fetch', '--quiet', 'origin', BRANCHE);
const REV = git('rev-parse', `origin/${BRANCHE}`);
if (git('status', '--porcelain', '--untracked-files=no')) {
  echec('Des modifications ne sont pas commitées. Ce qui part en ligne est origin/main : commitez et poussez, ou mettez-les de côté (git stash), puis relancez.');
}
const HEAD = git('rev-parse', 'HEAD');
if (HEAD !== REV) {
  echec(`Ce dossier (${HEAD.slice(0, 7)}) n'est pas origin/${BRANCHE} (${REV.slice(0, 7)}) : poussez vos commits (git push) ou mettez-vous à jour (git pull), puis relancez.`);
}
console.log(`${REV.slice(0, 12)} — ${git('log', '-1', '--format=%s', REV)}`);

// Un dossier propre à ce déploiement, effacé quoi qu'il arrive.
const TMP = mkdtempSync(path.join(os.tmpdir(), 'kibotos-deploy-'));
process.on('exit', () => { rmSync(TMP, { recursive: true, force: true }); });
const SRC = path.join(TMP, 'source');
mkdirSync(SRC);
const archive = path.join(TMP, 'source.tar');
git('archive', '--format=tar', `--output=${archive}`, REV);
lancer('tar', ['-xf', archive, '-C', SRC]);
rmSync(archive);
writeFileSync(path.join(SRC, 'REVISION'), `${REV}\n`);

const VERSION = JSON.parse(readFileSync(path.join(SRC, 'package.json'), 'utf8')).version;
etape(`Kibôtos ${VERSION} → ${HOTE}:${DOSSIER}`);
lancer(process.execPath, ['scripts/version.mjs', '--check'], { cwd: SRC, stdio: ['ignore', 'ignore', 'inherit'] });

if (!ESSAI) {
  // Les migrations de données passent au redémarrage : une copie complète de la
  // base du serveur d'abord, qui ne se reconstruit pas depuis la locale.
  etape('Sauvegarde complète de la base du serveur');
  distant('npm run backup:full --silent');
  // Au premier envoi, le back-office n'existe pas encore là-bas : rien à sauvegarder.
  if (AVEC_BACKOFFICE) distant('if [ -f backoffice/server/dist/cli/backup.js ]; then cd backoffice/server && node dist/cli/backup.js; fi');
}

// Construit ici, depuis les verrous du commit : le serveur n'a pas les outils de build.
etape('Construction du front');
lancer('npm', ['ci', '--prefix', 'client', '--no-audit', '--no-fund', '--loglevel=error'], { cwd: SRC });
lancer('npm', ['--prefix', 'client', 'run', 'build'], { cwd: SRC, stdio: ['ignore', 'ignore', 'inherit'] });

if (AVEC_BACKOFFICE) {
  etape('Construction du back-office');
  for (const partie of ['server', 'front']) {
    const cwd = path.join(SRC, 'backoffice', partie);
    lancer('npm', ['ci', '--no-audit', '--no-fund', '--loglevel=error'], { cwd });
    lancer('npm', ['run', 'build'], { cwd, stdio: ['ignore', 'ignore', 'inherit'] });
  }
}

etape(ESSAI ? 'Ce qui serait copié (essai)' : 'Copie du code');
// client/dist est ignoré par git mais doit partir ; tout le reste suit .gitignore.
// Les règles s'appliquent dans l'ordre : la première qui correspond l'emporte.
// Ce qui n'existe que sur le serveur est protégé par des règles explicites
// (« P ») : les règles lues dans .gitignore ne protègent de l'effacement que si
// le serveur a déjà son .gitignore — au premier envoi, rsync a effacé le .env.
// --checksum : git archive date chaque fichier du commit, seul le contenu compte.
lancer('rsync', [
  '-az', '--checksum', '--no-owner', '--no-group', '--delete-after', '--itemize-changes', ...(ESSAI ? ['--dry-run'] : []),
  ...['/.env', '/backups/', '/logs/', '/storage/', '/public/images/s/', '/node_modules/',
    '/backoffice/server/.env', '/backoffice/server/backups/', '/backoffice/server/node_modules/']
    .flatMap((p) => [`--filter=P ${p}`, `--exclude=${p}`]),
  '--include=/client/', '--include=/client/dist/***',
  // Sans --avec-backoffice, celui déjà en ligne garde sa version compilée.
  ...['server', 'front'].map((p) => (AVEC_BACKOFFICE ? `--include=/backoffice/${p}/dist/***` : `--filter=P /backoffice/${p}/dist/`)),
  '--exclude=/.git/', '--exclude=/.claude/',
  '--exclude=/mobile/app/android/', '--exclude=/mobile/designs/', '--exclude=/mobile/node_modules/',
  '--filter=:- .gitignore',
  './', `${HOTE}:${DOSSIER}/`,
], { cwd: SRC });
if (ESSAI) process.exit(0);

etape('Dépendances du serveur (sans les outils de développement)');
distant('npm ci --omit=dev --no-audit --no-fund --no-update-notifier --loglevel=error');

if (AVEC_BACKOFFICE) distant('cd backoffice/server; test -s .env || { echo "backoffice/server/.env manque : deploy/README.md" >&2; exit 1; }; npm ci --omit=dev --no-audit --no-fund --no-update-notifier --loglevel=error');

const PROCESSUS = AVEC_BACKOFFICE ? 'kibotos,kibotos-backoffice' : 'kibotos';
etape(`Relance de : ${PROCESSUS}`);
distant(`pm2 startOrReload deploy/ecosystem.config.cjs --only ${PROCESSUS} --update-env`);

etape(`Contrôle : https://${DOMAINE}/api/health`);
const enLigne = spawnSync('ssh', ['-o', 'BatchMode=yes', HOTE, `cat ${DOSSIER}/REVISION`], { encoding: 'utf8' });
if (enLigne.stdout.trim() !== REV) echec(`${DOSSIER}/REVISION ne porte pas ${REV.slice(0, 12)} : la copie n'est pas complète.`);
for (let i = 0; i < 30; i += 1) {
  await new Promise((r) => { setTimeout(r, 2000); });
  try {
    const r = await (await fetch(`https://${DOMAINE}/api/health`, { cache: 'no-store' })).json();
    if (r.ok && r.version === VERSION) {
      console.log(`\n✔ Kibôtos ${VERSION} (${REV.slice(0, 12)}, origin/${BRANCHE}) en ligne : https://${DOMAINE}`);
      process.exit(0);
    }
  } catch { /* le serveur redémarre */ }
}
echec(`Le serveur ne répond pas en ${VERSION} après 60 s : ssh ${HOTE} 'pm2 logs kibotos --lines 50'`);
