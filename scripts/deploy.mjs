#!/usr/bin/env node
/**
 * Met en ligne la version de ce dossier sur https://kibotos.cephalosophie.com.
 *
 *   npm run deploy               vérifie, construit, copie, installe, relance, contrôle
 *   npm run deploy -- --essai    montre ce qui serait copié, sans rien changer
 *
 * Ne touche que /opt/kibotos et le processus PM2 « kibotos » : jamais les autres
 * applications du serveur, ni sa base (la copie initiale est décrite dans
 * deploy/README.md), ni Nginx. Les fichiers ignorés par git (.env, backups/,
 * logs/, storage/, visuels envoyés…) ne sont ni copiés ni effacés là-bas.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOTE = process.env.KIBOTOS_DEPLOY_HOTE || 'root@217.160.186.250';
const DOSSIER = process.env.KIBOTOS_DEPLOY_DOSSIER || '/opt/kibotos';
const DOMAINE = process.env.KIBOTOS_DEPLOY_DOMAINE || 'kibotos.cephalosophie.com';
const NODE_BIN = '/root/.nvm/versions/node/v24.21.0/bin';
const ESSAI = process.argv.includes('--essai');
const VERSION = JSON.parse(readFileSync(path.join(RACINE, 'package.json'), 'utf8')).version;

const etape = (m) => console.log(`\n› ${m}`);
const echec = (m) => { console.error(`\n✖ ${m}`); process.exit(1); };
const lancer = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { cwd: RACINE, stdio: 'inherit', ...opts });
  if (r.status !== 0) echec(`${cmd} ${args.slice(0, 2).join(' ')}… a échoué (code ${r.status}).`);
  return r;
};
const distant = (script) => lancer('ssh', ['-o', 'BatchMode=yes', HOTE, `set -e; export PATH=${NODE_BIN}:$PATH; cd ${DOSSIER}; ${script}`]);

etape(`Kibôtos ${VERSION} → ${HOTE}:${DOSSIER}`);
lancer(process.execPath, ['scripts/version.mjs', '--check'], { stdio: ['ignore', 'ignore', 'inherit'] });

if (!ESSAI) {
  // Les migrations de données passent au redémarrage : une copie complète de la
  // base du serveur d'abord, qui ne se reconstruit pas depuis la locale.
  etape('Sauvegarde complète de la base du serveur');
  distant('npm run backup:full --silent');

  etape('Construction du front');
  lancer('npm', ['--prefix', 'client', 'run', 'build'], { stdio: ['ignore', 'ignore', 'inherit'] });
}

etape(ESSAI ? 'Ce qui serait copié (essai)' : 'Copie du code');
// client/dist est ignoré par git mais doit partir ; tout le reste suit .gitignore.
// Les règles s'appliquent dans l'ordre : la première qui correspond l'emporte.
// Ce qui n'existe que sur le serveur est protégé par des règles explicites
// (« P ») : les règles lues dans .gitignore ne protègent de l'effacement que si
// le serveur a déjà son .gitignore — au premier envoi, rsync a effacé le .env.
lancer('rsync', [
  '-az', '--no-owner', '--no-group', '--delete-after', '--itemize-changes', ...(ESSAI ? ['--dry-run'] : []),
  ...['/.env', '/backups/', '/logs/', '/storage/', '/public/images/s/', '/node_modules/']
    .flatMap((p) => [`--filter=P ${p}`, `--exclude=${p}`]),
  '--include=/client/', '--include=/client/dist/***',
  '--exclude=/.git/', '--exclude=/.claude/',
  '--exclude=/mobile/app/android/', '--exclude=/mobile/designs/', '--exclude=/mobile/node_modules/',
  '--filter=:- .gitignore',
  './', `${HOTE}:${DOSSIER}/`,
]);
if (ESSAI) process.exit(0);

etape('Dépendances du serveur (sans les outils de développement)');
distant('npm ci --omit=dev --no-audit --no-fund --no-update-notifier --loglevel=error');

etape('Relance du seul processus « kibotos »');
distant('pm2 startOrReload deploy/ecosystem.config.cjs --only kibotos --update-env');

etape(`Contrôle : https://${DOMAINE}/api/health`);
for (let i = 0; i < 30; i += 1) {
  await new Promise((r) => { setTimeout(r, 2000); });
  try {
    const r = await (await fetch(`https://${DOMAINE}/api/health`, { cache: 'no-store' })).json();
    if (r.ok && r.version === VERSION) {
      console.log(`\n✔ Kibôtos ${VERSION} en ligne : https://${DOMAINE}`);
      process.exit(0);
    }
  } catch { /* le serveur redémarre */ }
}
echec(`Le serveur ne répond pas en ${VERSION} après 60 s : ssh ${HOTE} 'pm2 logs kibotos --lines 50'`);
