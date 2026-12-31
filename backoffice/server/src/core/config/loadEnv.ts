import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const ENVIRONMENTS = ['local', 'dev', 'test', 'recette', 'prod'];
/** Le nom que porte la base d'un environnement de travail : on ne s'y trompe pas de données. */
const WORK_DATABASES: Readonly<Record<string, RegExp>> = { dev: /_dev$/, test: /_test$|_autotest_/, recette: /_recette$/ };

const readEnvFile = (relative: string): NodeJS.Dict<string> => {
  const file = fileURLToPath(new URL(relative, import.meta.url));
  return existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
};

/**
 * Remplit `process.env` pour l'environnement demandé (`KIBOTOS_ENV`), comme le
 * fait Kibôtos (`server/src/core/config/environment.js`). L'emporte, dans
 * l'ordre : une variable déjà définie (PM2, shell), le profil versionné
 * `config/environments/<nom>.env`, puis `backoffice/server/.env`.
 */
export function loadEnv(): void {
  const machine = readEnvFile('../../../.env');
  const name = process.env['KIBOTOS_ENV'] || machine['KIBOTOS_ENV'] || 'local';
  if (!ENVIRONMENTS.includes(name)) throw new Error(`KIBOTOS_ENV « ${name} » inconnu : ${ENVIRONMENTS.join(', ')}`);

  for (const values of [readEnvFile(`../../../../../config/environments/${name}.env`), machine]) {
    for (const [key, value] of Object.entries(values)) process.env[key] ??= value;
  }
  process.env['KIBOTOS_ENV'] = name;

  const database = process.env['BACKOFFICE_MONGO_DB'] ?? '';
  if (WORK_DATABASES[name] && !WORK_DATABASES[name].test(database)) {
    throw new Error(`La base « ${database} » n'est pas une base de ${name} : rien ne démarre pour ne pas toucher de vraies données`);
  }
}
