// Tout Kibôtos sous PM2 : l'application (web, mobile, API) et le back-office.
//   npm run pm2:start     lance les deux — bases réelles, http://127.0.0.1:4000 et :4050
//   npm run pm2:test      lance les deux sur les bases de test — :4100 et :4150, pour essayer sans risque
//   npm run pm2:restart   relance les deux (après une mise à jour du code)
//   npm run pm2:status    état des processus
//   npm run pm2:logs      journaux en direct (copie dans logs/)
//   npm run pm2:stop      arrête tout ce que ce fichier a lancé
//   npm run pm2:save      retient la liste, pour « pm2 startup » au démarrage de la machine
//
// Premier lancement : les clés partagées, puis le premier compte de l'équipe,
//   npm run backoffice:init
//   npm run backoffice:admin -- --username <identifiant>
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
  // Le cache et le limiteur vivent en mémoire : une fuite se verrait ici.
  max_memory_restart: '700M',
  merge_logs: true,
};

// Le back-office a sa propre base et joint Kibôtos par son canal de service.
const backoffice = {
  ...base,
  script: 'scripts/launch-backoffice.mjs',
  kill_timeout: 7000, // il laisse finir un import en cours, cinq secondes au plus
};

const logs = (name) => ({
  out_file: `logs/${name}.out.log`,
  error_file: `logs/${name}.err.log`,
});

module.exports = {
  apps: [
    {
      ...base,
      ...logs('kibotos'),
      name: 'kibotos',
      env: { NODE_ENV: 'production', PORT: '4000', MONGO_DB: 'pokedex' },
    },
    {
      ...backoffice,
      ...logs('kibotos-backoffice'),
      name: 'kibotos-backoffice',
      env: { NODE_ENV: 'production', BACKOFFICE_PORT: '4050', BACKOFFICE_MONGO_DB: 'kibotos_backoffice' },
    },
    {
      ...base,
      ...logs('kibotos-test'),
      name: 'kibotos-test',
      autorestart: false,
      // Base de test : ses visuels privés ne se mêlent pas à ceux de la vraie base.
      env: { NODE_ENV: 'production', PORT: '4100', MONGO_DB: 'pokedex_test', KIBOTOS_STORAGE_DIR: 'storage-test', KIBOTOS_SERVICE_PORT: '4110' },
    },
    {
      ...backoffice,
      ...logs('kibotos-backoffice-test'),
      name: 'kibotos-backoffice-test',
      autorestart: false,
      env: {
        NODE_ENV: 'production', BACKOFFICE_PORT: '4150', BACKOFFICE_MONGO_DB: 'kibotos_backoffice_test', KIBOTOS_SERVICE_URL: 'http://127.0.0.1:4110',
      },
    },
  ],
};
