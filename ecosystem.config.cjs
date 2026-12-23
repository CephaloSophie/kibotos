// Tout Kibôtos sous PM2 : l'application (web, mobile, API) et son back-office.
//
//   npm run pm2:start     environnement local — http://127.0.0.1:4000 et :4050
//   npm run pm2:test      environnement test — :4100 et :4150, pour essayer sans risque
//   npm run pm2:recette   environnement recette — :4400 et :4450
//   npm run pm2:restart   relance les deux de l'environnement local (après une mise à jour)
//   npm run pm2:status    état des processus
//   npm run pm2:logs      journaux en direct (copie dans logs/)
//   npm run pm2:stop      arrête tout ce que ce fichier a lancé
//   npm run pm2:save      retient la liste, pour « pm2 startup » au démarrage de la machine
//
// Premier lancement : les clés partagées, puis le premier compte de l'équipe,
//   npm run backoffice:init
//   npm run backoffice:admin -- --username <identifiant>
//
// Ports, bases et dossiers ne sont pas ici : chaque processus ne reçoit que le
// nom de son environnement et lit son profil (config/environments/<nom>.env).
const common = {
  cwd: __dirname,
  interpreter: 'node',
  // Une seule instance : MongoDB est en mode standalone, et le cache comme le
  // limiteur de connexions vivent en mémoire.
  exec_mode: 'fork',
  instances: 1,
  // Le serveur fait une sauvegarde à chaque démarrage : un plantage en boucle
  // remplirait backups/. D'où un démarrage « stable » exigé et des relances espacées.
  min_uptime: '30s',
  max_restarts: 10,
  exp_backoff_restart_delay: 2000,
  // Chaque serveur laisse finir ce qui est en cours, cinq secondes au plus.
  kill_timeout: 7000,
  watch: false,
  time: true,
  // Le cache et le limiteur vivent en mémoire : une fuite se verrait ici.
  max_memory_restart: '700M',
  merge_logs: true,
};

const PROGRAMS = { kibotos: 'scripts/launch.mjs', 'kibotos-backoffice': 'scripts/launch-backoffice.mjs' };

/** Les deux processus d'un environnement ; `local` et `prod` portent le nom court. */
const appsOf = (environment, { autorestart }) => Object.entries(PROGRAMS).map(([program, script]) => {
  const name = ['local', 'prod'].includes(environment) ? program : `${program}-${environment}`;
  return {
    ...common,
    name,
    script,
    autorestart,
    out_file: `logs/${name}.out.log`,
    error_file: `logs/${name}.err.log`,
    env: { NODE_ENV: 'production', KIBOTOS_ENV: environment },
  };
});

module.exports = {
  appsOf,
  apps: [
    ...appsOf('local', { autorestart: true }),
    // Lancés le temps d'un essai : s'ils tombent, on veut le voir.
    ...appsOf('test', { autorestart: false }),
    ...appsOf('recette', { autorestart: false }),
  ],
};
