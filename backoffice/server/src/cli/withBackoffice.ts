import { Backoffice } from '../Backoffice.js';
import { readConfig } from '../core/config/AppConfig.js';
import { loadEnv } from '../core/config/loadEnv.js';
import { Database } from '../core/database/Database.js';

/** Ouvre la base, exécute une commande, referme : sans démarrer de serveur. */
export async function withBackoffice(task: (backoffice: Backoffice) => Promise<void>): Promise<void> {
  let database: Database | null = null;
  try {
    loadEnv();
    const config = readConfig(process.env);
    database = new Database(config.mongoUrl, config.mongoDb);
    await database.connect();
    await task(new Backoffice(config, database));
  } catch (err) {
    console.error('✖', err instanceof Error ? err.message : err);
    process.exitCode = 1;
  } finally {
    await database?.close();
  }
}
