import { close } from '../core/database/connection.js';

const GRACE_MS = 5000;

/** Arrêt propre : plus de nouvelles requêtes, celles en cours finissent, puis la base se ferme. */
export function shutdownOnSignal({ server, service, stopUpkeep }) {
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    stopUpkeep();
    service?.close();
    server.close(async () => {
      await close().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => process.exit(0), GRACE_MS).unref();
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}
