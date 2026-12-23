import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';

/**
 * Les cinq environnements de Kibôtos : `config/environments/<nom>.env`.
 *
 * `KIBOTOS_ENV` choisit (« local » sinon). Le profil, versionné, dit ce qui
 * fait l'environnement : ses ports, sa base, ses dossiers. Le `.env`, jamais
 * versionné, le complète : adresse de MongoDB, clés. Dans l'ordre, l'emporte :
 *
 *   1. une variable déjà définie (shell, PM2) ;
 *   2. le profil de l'environnement ;
 *   3. le `.env`.
 *
 * Le profil passe avant le `.env` exprès : un `MONGO_DB=pokedex` qui y traîne
 * n'envoie pas l'environnement de test écrire dans la vraie collection.
 */
export const ROOT = path.resolve(import.meta.dirname, '../../../..');
export const ENVIRONMENTS = ['local', 'dev', 'test', 'recette', 'prod'];

/** Le nom que porte la base d'un environnement de travail : on ne s'y trompe pas de données. */
const WORK_DATABASES = { dev: /_dev$/, test: /_test$|_autotest_/, recette: /_recette$/ };
const readEnvFile = (file) => (existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {});

/** Le profil versionné d'un environnement, tel quel. */
export const profileOf = (name) => readEnvFile(path.join(ROOT, 'config/environments', `${name}.env`));

/** Ce qui interdit de démarrer : une base qui n'est pas celle de l'environnement. */
export function environmentProblems(name, env) {
  if (!ENVIRONMENTS.includes(name)) {
    return [`KIBOTOS_ENV « ${name} » inconnu : ${ENVIRONMENTS.join(', ')}`];
  }
  const problems = [];
  const database = env.MONGO_DB ?? '';
  if (WORK_DATABASES[name] && !WORK_DATABASES[name].test(database)) {
    problems.push(`La base « ${database} » n'est pas une base de ${name} : rien ne démarre pour ne pas toucher de vraies données`);
  }
  if (name === 'prod') {
    if (Object.values(WORK_DATABASES).some((rx) => rx.test(database))) problems.push(`La production ne tourne pas sur « ${database} », une base de travail`);
    if (env.KIBOTOS_COOKIE_SECURE !== '1') problems.push('En production, le cookie de session exige HTTPS : KIBOTOS_COOKIE_SECURE=1');
  }
  return problems;
}

/**
 * Remplit `process.env` pour l'environnement demandé et le contrôle. À appeler
 * avant d'importer le reste : certains modules lisent leurs réglages au chargement.
 */
export function loadEnvironment() {
  const machine = readEnvFile(path.join(ROOT, '.env'));
  const name = process.env.KIBOTOS_ENV || machine.KIBOTOS_ENV || 'local';
  for (const values of [profileOf(name), machine]) {
    for (const [key, value] of Object.entries(values)) process.env[key] ??= value;
  }
  process.env.KIBOTOS_ENV = name;
  const problems = environmentProblems(name, process.env);
  if (problems.length) throw new Error(problems.join('\n'));
  return name;
}
