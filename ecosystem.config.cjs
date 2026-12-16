// Kibôtos sous PM2.
//   npm run pm2:start     lance Kibôtos — base réelle, http://127.0.0.1:4000
//   npm run pm2:test      lance la base de test — http://127.0.0.1:4100, pour essayer sans risque
//   npm run pm2:status    état des processus
//   npm run pm2:logs      journaux en direct
//   npm run pm2:stop      arrête tout ce que ce fichier a lancé
//
// PM2 lance scripts/launch.mjs, comme « npm start » : MongoDB démarré au besoin,
// front recompilé s'il a changé, puis le serveur. Les variables posées ici
// l'emportent sur .env (process.loadEnvFile ne remplace jamais une variable
// déjà définie) : c'est ce qui permet à kibotos-test de viser la base de test.
const base = {
  script: 'scripts/launch.mjs',
  cwd: __dirname,
  interpreter: 'node',
  // Une seule instance : MongoDB est en mode standalone et le serveur n'est pas
  // fait pour tourner en grappe.
  exec_mode: 'fork',
  instances: 1,
  autorestart: true,
  // Le serveur fait une sauvegarde à chaque démarrage : un plantage en boucle
  // remplirait backups/. D'où un démarrage « stable » exigé et des relances espacées.
  min_uptime: '30s',
  max_restarts: 10,
  exp_backoff_restart_delay: 2000,
  kill_timeout: 5000, // launch.mjs arrête proprement le serveur sur SIGINT
  watch: false,
  time: true,
};

module.exports = {
  apps: [
    { ...base, name: 'kibotos', env: { NODE_ENV: 'production', PORT: '4000', MONGO_DB: 'pokedex' } },
    { ...base, name: 'kibotos-test', autorestart: false, env: { NODE_ENV: 'production', PORT: '4100', MONGO_DB: 'pokedex_test' } },
  ],
};
