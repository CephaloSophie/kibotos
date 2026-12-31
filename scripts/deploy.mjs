#!/usr/bin/env node
/**
 * Met en ligne, sur https://kibotos.cephalosophie.com, la branche main telle qu'elle
 * est sur GitHub.
 *
 *   npm run deploy -- --avec-backoffice   Kibôtos et son back-office (processus « kibotos-backoffice »)
 *   npm run deploy -- --sans-backoffice   Kibôtos seul : plus rien n'administre le site
 *   npm run deploy -- --essai             construit et montre ce qui serait copié, sans rien changer là-bas
 *
 * Ce qui part est le commit de origin/main, extrait par git archive dans un dossier
 * temporaire et construit là : jamais un fichier modifié, oublié ou non poussé de ce
 * dossier-ci. Le script refuse donc de partir si ce dossier n'est pas exactement
 * origin/main — on saurait mal ce qu'on met en ligne. Le serveur n'a aucun accès à
 * GitHub ; le commit déployé est écrit dans /opt/kibotos/REVISION.
 *
 * Ne touche que /opt/kibotos et les processus PM2 « kibotos » et, s'il est demandé,
 * « kibotos-backoffice » : jamais les autres applications du serveur, ni sa base (la
 * copie initiale est décrite dans deploy/README.md), ni Nginx. Les fichiers ignorés
 * par git (.env, backups/, logs/, storage/, visuels envoyés…) ne sont ni copiés ni
 * effacés là-bas.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from '../server/src/core/config/environment.js';
import { readArgs } from './lib/args.mjs';
import { abort } from './lib/console.mjs';

const HOST = process.env.KIBOTOS_DEPLOY_HOTE || 'root@217.160.186.250';
const FOLDER = process.env.KIBOTOS_DEPLOY_DOSSIER || '/opt/kibotos';
const DOMAIN = process.env.KIBOTOS_DEPLOY_DOMAINE || 'kibotos.cephalosophie.com';
const BRANCH = 'main';
const NODE_BIN = '/root/.nvm/versions/node/v24.21.0/bin';
const NPM_CI = ['ci', '--no-audit', '--no-fund', '--loglevel=error'];
const NPM_CI_REMOTE = 'npm ci --omit=dev --no-audit --no-fund --no-update-notifier --loglevel=error';
const QUIET = ['ignore', 'ignore', 'inherit'];

/** Ce qui n'existe que sur le serveur : ni copié, ni effacé. */
const SERVER_ONLY = [
  '/.env', '/backups/', '/logs/', '/storage/', '/public/images/s/', '/node_modules/',
  '/backoffice/server/.env', '/backoffice/server/backups/', '/backoffice/server/node_modules/',
];

const { flag } = readArgs();
const TRIAL = flag('--essai');
const WITH_BACKOFFICE = flag('--avec-backoffice');

const step = (message) => console.log(`\n› ${message}`);
const short = (revision) => revision.slice(0, 12);

function run(command, args, options = {}) {
  const { status } = spawnSync(command, args, { cwd: ROOT, stdio: 'inherit', ...options });
  if (status !== 0) abort(`${command} ${args.slice(0, 2).join(' ')}… a échoué (code ${status}).`);
}

function git(...args) {
  const { status, stdout, stderr } = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  if (status !== 0) abort(`git ${args[0]} a échoué : ${(stderr || '').trim()}`);
  return stdout.trim();
}

const ssh = (script) => ['-o', 'BatchMode=yes', HOST, script];
const remote = (script) => run('ssh', ssh(`set -e; export PATH=${NODE_BIN}:$PATH KIBOTOS_ENV=prod; cd ${FOLDER}; ${script}`));

/**
 * Depuis la 2.5.0, l'administration n'est plus dans Kibôtos : la mettre en ligne
 * sans le back-office laisserait le site sans administration. On le dit, on ne le
 * devine pas.
 */
function assertChoice() {
  if (TRIAL || WITH_BACKOFFICE || flag('--sans-backoffice')) return;
  abort('Précisez --avec-backoffice (préparez-le d\'abord : deploy/README.md) ou --sans-backoffice (le site n\'aura plus d\'administration).');
}

/** Le commit de origin/main, si ce dossier est exactement lui. */
function publishedRevision() {
  step(`GitHub : ${BRANCH}`);
  git('fetch', '--quiet', 'origin', BRANCH);
  const revision = git('rev-parse', `origin/${BRANCH}`);
  if (git('status', '--porcelain', '--untracked-files=no')) {
    abort('Des modifications ne sont pas commitées. Ce qui part en ligne est origin/main : commitez et poussez, ou mettez-les de côté (git stash), puis relancez.');
  }
  const head = git('rev-parse', 'HEAD');
  if (head !== revision) {
    abort(`Ce dossier (${head.slice(0, 7)}) n'est pas origin/${BRANCH} (${revision.slice(0, 7)}) : poussez vos commits (git push) ou mettez-vous à jour (git pull), puis relancez.`);
  }
  console.log(`${short(revision)} — ${git('log', '-1', '--format=%s', revision)}`);
  return revision;
}

/** Extrait le commit dans un dossier propre à ce déploiement, effacé quoi qu'il arrive. */
function extract(revision) {
  const temporary = mkdtempSync(path.join(os.tmpdir(), 'kibotos-deploy-'));
  process.on('exit', () => rmSync(temporary, { recursive: true, force: true }));
  const source = path.join(temporary, 'source');
  const archive = path.join(temporary, 'source.tar');
  mkdirSync(source);
  git('archive', '--format=tar', `--output=${archive}`, revision);
  run('tar', ['-xf', archive, '-C', source]);
  rmSync(archive);
  writeFileSync(path.join(source, 'REVISION'), `${revision}\n`);
  return source;
}

/**
 * Le .env du serveur doit nommer son environnement : sans lui, une commande
 * lancée à la main là-bas (une sauvegarde) viserait la base d'un poste local.
 */
function assertRemoteEnvironment() {
  const { status } = spawnSync('ssh', ssh(`grep -q '^KIBOTOS_ENV=prod$' ${FOLDER}/.env`), { stdio: 'inherit' });
  if (status !== 0) abort(`Ajoutez d'abord la ligne KIBOTOS_ENV=prod à ${FOLDER}/.env sur le serveur (deploy/README.md).`);
}

/**
 * Les migrations de données passent au redémarrage : une copie complète des bases
 * du serveur d'abord, qui ne se reconstruisent pas depuis les locales.
 */
function backUpServer() {
  step('Sauvegarde complète de la base du serveur');
  // Dans la rotation des 30 jours. Un serveur d'avant la 2.8.0 n'a pas cette commande.
  remote('npm run backup:daily --silent || npm run backup:full --silent');
  // Au premier envoi, le back-office n'existe pas encore là-bas : rien à sauvegarder.
  if (WITH_BACKOFFICE) remote('if [ -f backoffice/server/dist/cli/backup.js ]; then cd backoffice/server && node dist/cli/backup.js; fi');
}

/** Construit ici, depuis les verrous du commit : le serveur n'a pas les outils de build. */
function build(source) {
  step('Construction du front');
  run('npm', ['ci', '--prefix', 'client', ...NPM_CI.slice(1)], { cwd: source });
  run('npm', ['--prefix', 'client', 'run', 'build'], { cwd: source, stdio: QUIET });
  if (!WITH_BACKOFFICE) return;
  step('Construction du back-office');
  for (const part of ['server', 'front']) {
    const cwd = path.join(source, 'backoffice', part);
    run('npm', NPM_CI, { cwd });
    run('npm', ['run', 'build'], { cwd, stdio: QUIET });
  }
}

/**
 * client/dist est ignoré par git mais doit partir ; tout le reste suit .gitignore.
 * Les règles s'appliquent dans l'ordre : la première qui correspond l'emporte.
 *
 * Ce qui n'existe que sur le serveur est protégé par des règles explicites (« P ») :
 * celles lues dans .gitignore ne protègent de l'effacement que si le serveur a déjà
 * son .gitignore — au premier envoi, rsync a effacé le .env.
 * --checksum : git archive date chaque fichier du commit, seul le contenu compte.
 */
function copy(source) {
  step(TRIAL ? 'Ce qui serait copié (essai)' : 'Copie du code');
  run('rsync', [
    '-az', '--checksum', '--no-owner', '--no-group', '--delete-after', '--itemize-changes', ...(TRIAL ? ['--dry-run'] : []),
    ...SERVER_ONLY.flatMap((kept) => [`--filter=P ${kept}`, `--exclude=${kept}`]),
    '--include=/client/', '--include=/client/dist/***',
    // Sans --avec-backoffice, celui déjà en ligne garde sa version compilée.
    ...['server', 'front'].map((part) => (WITH_BACKOFFICE ? `--include=/backoffice/${part}/dist/***` : `--filter=P /backoffice/${part}/dist/`)),
    '--exclude=/.git/', '--exclude=/.claude/',
    '--exclude=/mobile/app/android/', '--exclude=/mobile/designs/', '--exclude=/mobile/node_modules/',
    '--filter=:- .gitignore',
    './', `${HOST}:${FOLDER}/`,
  ], { cwd: source });
}

function installAndRestart() {
  step('Dépendances du serveur (sans les outils de développement)');
  remote(NPM_CI_REMOTE);
  if (WITH_BACKOFFICE) {
    remote(`cd backoffice/server; test -s .env || { echo "backoffice/server/.env manque : deploy/README.md" >&2; exit 1; }; ${NPM_CI_REMOTE}`);
  }
  const processes = WITH_BACKOFFICE ? 'kibotos,kibotos-backoffice' : 'kibotos';
  step(`Relance de : ${processes}`);
  remote(`pm2 startOrReload deploy/ecosystem.config.cjs --only ${processes} --update-env`);
}

/** Le site répond dans la nouvelle version, en une minute au plus. */
async function check(revision, version) {
  step(`Contrôle : https://${DOMAIN}/api/health`);
  const { stdout } = spawnSync('ssh', ssh(`cat ${FOLDER}/REVISION`), { encoding: 'utf8' });
  if (stdout.trim() !== revision) abort(`${FOLDER}/REVISION ne porte pas ${short(revision)} : la copie n'est pas complète.`);
  for (let i = 0; i < 30; i += 1) {
    await new Promise((resolve) => { setTimeout(resolve, 2000); });
    try {
      const health = await (await fetch(`https://${DOMAIN}/api/health`, { cache: 'no-store' })).json();
      if (health.ok && health.version === version) return;
    } catch { /* le serveur redémarre */ }
  }
  abort(`Le serveur ne répond pas en ${version} après 60 s : ssh ${HOST} 'pm2 logs kibotos --lines 50'`);
}

assertChoice();
const revision = publishedRevision();
const source = extract(revision);
const { version } = JSON.parse(readFileSync(path.join(source, 'package.json'), 'utf8'));
step(`Kibôtos ${version} → ${HOST}:${FOLDER}`);
run(process.execPath, ['scripts/version.mjs', '--check'], { cwd: source, stdio: QUIET });

if (!TRIAL) {
  assertRemoteEnvironment();
  backUpServer();
}
build(source);
copy(source);
if (!TRIAL) {
  installAndRestart();
  await check(revision, version);
  console.log(`\n✔ Kibôtos ${version} (${short(revision)}, origin/${BRANCH}) en ligne : https://${DOMAIN}`);
}
