import { config } from '../core/config/config.js';
import { connect } from '../core/database/connection.js';
import { autoBackup } from '../modules/backup/services/autoBackup.js';
import { ensureDefaultCategory } from '../modules/categories/services/ensureDefaultCategory.js';
import { loadPublication } from '../modules/economy/services/publication.js';
import { settlePending } from '../modules/economy/services/wallet.js';
import { flushStaleSeries } from '../modules/series/services/statsQueue.js';
import { legacyDataReport } from './migrations/adoptLegacyData.js';
import { runMigrations } from './migrations/index.js';

/** Une copie de chaque collection avant toute migration. La manquer n'empêche pas d'ouvrir. */
async function backupFirst() {
  try {
    const saved = await autoBackup();
    if (saved) console.log(`✔ Sauvegarde : ${saved.users} compte(s), ${saved.cards} carte(s), ${saved.copies} exemplaire(s)`);
  } catch (err) {
    console.warn('⚠ Sauvegarde automatique impossible :', err.message);
  }
}

/** Réglages reçus du back-office, puis opérations coupées par un arrêt. */
async function resumeEconomy() {
  const publication = await loadPublication();
  if (publication) console.log(`✔ Réglages de l'économie : révision ${publication.revision}`);
  const settled = await settlePending({ olderThanMs: 0 });
  if (settled.done || settled.abandoned) {
    console.log(`✔ Opérations reprises : ${settled.done} confirmée(s), ${settled.abandoned} abandonnée(s)`);
  }
}

/** Données du prototype sans propriétaire : on prévient, sans rien toucher. */
async function warnAboutLegacyData() {
  const legacy = await legacyDataReport();
  if (!legacy.total) return;
  console.warn(`⚠ ${legacy.total} élément(s) sans propriétaire (prototype mono-utilisateur).`);
  console.warn('  Rattachez-les à un compte : npm run setup:admin -- --username <identifiant>');
}

/** Tout ce qui doit être vrai de la base avant d'accepter une requête. */
export async function prepareData() {
  await connect();
  console.log(`✔ MongoDB connecté (base « ${config.mongoDb()} »)`);
  await ensureDefaultCategory();
  await backupFirst();
  await runMigrations();
  await resumeEconomy();
  // Reprise par la tâche de fond : un recalcul raté n'empêche pas d'ouvrir.
  await flushStaleSeries().catch((err) => console.error('[compteurs]', err));
  await warnAboutLegacyData();
}
