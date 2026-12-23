#!/usr/bin/env node
/**
 * Crée (ou promeut) le premier compte de Kibôtos, et lui confie les données du
 * prototype qui n'ont pas encore de propriétaire. L'équipe d'administration, elle,
 * vit dans le back-office : `npm run backoffice:admin`.
 *
 *   KIBOTOS_ADMIN_PASSWORD='…' npm run setup:admin -- --username ameur [--display-name 'Ameur']
 *
 * Le mot de passe ne passe jamais en argument (il resterait dans l'historique
 * du shell et dans la liste des processus) : variable d'environnement, ou
 * saisie au clavier. Entre apostrophes simples si il contient un « $ ».
 *
 * Sans effet si on la relance : un compte existant garde son mot de passe
 * (sauf --reset-password), et les données déjà rattachées ne bougent plus.
 */
import readline from 'node:readline';
import { loadEnvironment } from '../server/src/core/config/environment.js';
import { readArgs } from './lib/args.mjs';

loadEnvironment();
const { flag, option } = readArgs();

const username = String(option('--username') ?? '').trim().toLowerCase();
if (!username) {
  console.error('Usage : KIBOTOS_ADMIN_PASSWORD=\'…\' npm run setup:admin -- --username <identifiant> [--display-name <nom>]');
  process.exit(1);
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => { if (s.includes(question)) rl.output.write(s); };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

const { close, connect } = await import('../server/src/core/database/connection.js');
const { col } = await import('../server/src/core/database/collections.js');
const { config } = await import('../server/src/core/config/config.js');
const { createUser } = await import('../server/src/modules/users/services/createUser.js');
const { hashPassword, passwordProblem } = await import('../server/src/modules/auth/domain/passwords.js');
const { revokeUserSessions } = await import('../server/src/modules/auth/services/sessions.js');
const { ensureDefaultCategory } = await import('../server/src/modules/categories/services/ensureDefaultCategory.js');
const { adoptLegacyData, legacyDataReport } = await import('../server/src/bootstrap/migrations/adoptLegacyData.js');
const { audit } = await import('../server/src/modules/audit/services/audit.js');

await connect();
console.log(`Base « ${config.mongoDb()} »`);

try {
  let user = await col.users().findOne({ username });
  const resetPassword = flag('--reset-password');

  let password = process.env.KIBOTOS_ADMIN_PASSWORD;
  if ((!user || resetPassword) && !password) {
    if (!process.stdin.isTTY) throw new Error('Mot de passe attendu dans KIBOTOS_ADMIN_PASSWORD');
    password = await askHidden(`Mot de passe pour « ${username} » : `);
  }

  if (!user) {
    // Pas de favoris de départ : ceux du prototype vont lui revenir, avec les mêmes noms.
    user = await createUser({
      username,
      password,
      displayName: option('--display-name') ?? username,
      role: 'superadmin',
      starterFavorites: false,
    });
    console.log(`✔ Compte « ${username} » créé, super administrateur`);
    await audit(null, 'user.create', { type: 'user', id: user._id, label: username }, { meta: { role: 'superadmin', via: 'setup-admin' } });
  } else {
    const set = { role: 'superadmin', status: 'active', updatedAt: new Date() };
    if (resetPassword) {
      const problem = passwordProblem(password, username);
      if (problem) throw new Error(problem);
      set.passwordHash = await hashPassword(password);
      set.passwordChangedAt = new Date();
    }
    await col.users().updateOne({ _id: user._id }, { $set: set });
    if (resetPassword) await revokeUserSessions(user._id);
    if (user.role !== 'superadmin') {
      await audit(null, 'user.update', { type: 'user', id: user._id, label: username }, {
        changes: [{ field: 'role', from: user.role, to: 'superadmin' }], meta: { via: 'setup-admin' },
      });
    }
    user = await col.users().findOne({ _id: user._id });
    console.log(`✔ Compte « ${username} » existant : super administrateur${resetPassword ? ', mot de passe changé' : ''}`);
  }

  const category = await ensureDefaultCategory(user);
  if (!(user.categoryIds ?? []).some((id) => String(id) === String(category._id))) {
    await col.users().updateOne({ _id: user._id }, {
      $addToSet: { categoryIds: category._id },
      $set: { activeCategoryId: user.activeCategoryId ?? category._id },
    });
  }

  const before = await legacyDataReport();
  if (!before.total) {
    console.log('✔ Aucune donnée sans propriétaire : rien à rattacher');
  } else {
    const res = await adoptLegacyData(user);
    console.log(`✔ Rattaché à « ${username} » : ${res.series} série(s), ${res.items} carte(s) possédée(s), `
      + `${res.batches} lot(s), ${res.favorites} liste(s) de favoris, ${res.movements} mouvement(s), ${res.inventories} pointage(s)`);
    console.log(`  Catégorie : ${res.category}`);
  }

  const after = await legacyDataReport();
  if (after.total) console.warn(`⚠ Il reste ${after.total} élément(s) sans propriétaire`);
} catch (err) {
  console.error(`✖ ${err.message}`);
  process.exitCode = 1;
} finally {
  await close();
}
