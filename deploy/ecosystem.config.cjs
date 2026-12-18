// Kibôtos sur le serveur de production — https://kibotos.cephalosophie.com
// Lancé par « npm run deploy » : pm2 startOrReload deploy/ecosystem.config.cjs --only kibotos
// (PM2 ne reconnaît une configuration qu’à son nom : *.config.cjs.)
//
// Les réglages de PM2 (une instance, relances espacées, mémoire) sont ceux de
// ecosystem.config.cjs. Seuls changent le dossier, Node et l'environnement :
// PORT, HOST, MONGO_URL… viennent de /opt/kibotos/.env, jamais d'ici — une
// variable posée ici l'emporterait sur .env (process.loadEnvFile).
const path = require('node:path');
const { apps: [kibotos] } = require('../ecosystem.config.cjs');

const RACINE = path.join(__dirname, '..');

module.exports = {
  apps: [{
    ...kibotos,
    name: 'kibotos',
    cwd: RACINE,
    // Node 24 de nvm : le node par défaut du serveur (22) est celui des autres applications.
    interpreter: process.env.KIBOTOS_NODE || '/root/.nvm/versions/node/v24.21.0/bin/node',
    out_file: path.join(RACINE, 'logs/kibotos.out.log'),
    error_file: path.join(RACINE, 'logs/kibotos.err.log'),
    // Jamais de Docker ici : MongoDB tourne déjà pour les autres applications.
    env: { NODE_ENV: 'production', KIBOTOS_SANS_DOCKER: '1' },
  }],
};
