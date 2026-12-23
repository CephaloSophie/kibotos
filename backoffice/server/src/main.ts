import { Backoffice } from './Backoffice.js';
import { readConfig } from './core/config/AppConfig.js';
import { loadEnv } from './core/config/loadEnv.js';
import { Database } from './core/database/Database.js';

async function main(): Promise<void> {
  loadEnv();
  const config = readConfig(process.env);
  const database = new Database(config.mongoUrl, config.mongoDb);
  const backoffice = new Backoffice(config, database);
  await database.connect();
  await backoffice.start();

  const server = backoffice.http().listen(config.port, config.host, () => {
    console.log(`✔ Back-office sur http://${config.host}:${config.port} (base « ${config.mongoDb} »)`);
  });
  // Un import relayé peut dépasser les cinq minutes que Node accorde à une requête.
  server.requestTimeout = 0;

  let stopping = false;
  const stop = (): void => {
    if (stopping) return;
    stopping = true;
    setTimeout(() => process.exit(0), 5000).unref();
    server.close(() => {
      void backoffice.stop().then(() => database.close()).finally(() => process.exit(0));
    });
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((err: unknown) => {
  console.error('✖', err instanceof Error ? err.message : err);
  process.exit(1);
});
