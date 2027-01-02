#!/usr/bin/env node
/**
 * La base se contredit-elle ? La relit en entier et le dit, sans rien écrire :
 * ni donnée, ni index, ni règle.
 *
 *   npm run data:check
 *   KIBOTOS_ENV=test npm run data:check
 *
 * Sort en erreur si quelque chose ne va pas. Ne répare rien : ce qu'il montre
 * se regarde avec son propriétaire, après une sauvegarde.
 */
import { loadEnvironment } from '../server/src/core/config/environment.js';
import { fail, ok, warn } from './lib/console.mjs';

loadEnvironment();
const { config } = await import('../server/src/core/config/config.js');
const { close, connect } = await import('../server/src/core/database/connection.js');
const { checkIntegrity } = await import('../server/src/modules/integrity/services/checkIntegrity.js');

try {
  await connect({ readOnly: true });
  const results = await checkIntegrity();
  const faults = results.filter((r) => r.count);
  for (const { label, count, sample } of faults) warn(`${label} : ${count}\n    ${sample.join(', ')}${count > sample.length ? '…' : ''}`);
  if (faults.length) fail(`Base « ${config.mongoDb()} » : ${faults.length} vérification(s) sur ${results.length} trouvent quelque chose.`);
  else ok(`Base « ${config.mongoDb()} » : ${results.length} vérifications, rien à redire.`);
  process.exitCode = faults.length ? 1 : 0;
} catch (err) {
  fail(err.message);
  process.exitCode = 1;
} finally {
  await close();
}
