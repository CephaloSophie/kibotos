import { loadEnvironment } from './core/config/environment.js';

try {
  loadEnvironment();
} catch (err) {
  console.error(`✖ ${err.message}`);
  process.exit(1);
}

// Importés après : certains modules lisent leurs réglages à leur chargement.
const { prepareData } = await import('./bootstrap/prepareData.js');
const { listenToBackoffice, listenToPlayers } = await import('./bootstrap/listen.js');
const { startUpkeep } = await import('./bootstrap/upkeep.js');
const { shutdownOnSignal } = await import('./bootstrap/shutdown.js');

try {
  await prepareData();
} catch (err) {
  console.error('✖ MongoDB injoignable :', err.message);
  console.error('  Démarrez la base avec « npm run db:up » (Docker) puis relancez.');
  process.exit(1);
}

const server = listenToPlayers();
const service = listenToBackoffice();
shutdownOnSignal({ server, service, stopUpkeep: startUpkeep() });
