// Kibôtos sur le serveur de production — https://kibotos.cephalosophie.com
// Lancé par « npm run deploy » : pm2 startOrReload deploy/ecosystem.config.cjs --only kibotos
// (PM2 ne reconnaît une configuration qu'à son nom : *.config.cjs.)
//
// Les réglages de PM2 (une instance, relances espacées, mémoire) sont ceux de
// ecosystem.config.cjs ; ports et base, ceux du profil config/environments/prod.env.
// Les secrets sont dans /opt/kibotos/.env et backoffice/server/.env, jamais ici.
const path = require('node:path');
const { appsOf } = require('../ecosystem.config.cjs');

const ROOT = path.join(__dirname, '..');
// Node 24 de nvm : le node par défaut du serveur (22) est celui des autres applications.
const NODE = process.env.KIBOTOS_NODE || '/root/.nvm/versions/node/v24.21.0/bin/node';

module.exports = {
  // « kibotos-backoffice » n'est lancé que par « npm run deploy -- --avec-backoffice ».
  apps: appsOf('prod', { autorestart: true }).map((app) => ({
    ...app,
    cwd: ROOT,
    interpreter: NODE,
    out_file: path.join(ROOT, app.out_file),
    error_file: path.join(ROOT, app.error_file),
    // Le résultat compilé arrive tout prêt : rien à reconstruire sur le serveur.
    env: { ...app.env, BACKOFFICE_PREBUILT: '1' },
  })),
};
