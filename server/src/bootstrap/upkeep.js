import { dailyBackup } from '../modules/backup/services/dailyBackup.js';
import { settlePending } from '../modules/economy/services/wallet.js';
import { flushStaleSeries } from '../modules/series/services/statsQueue.js';
import { finishDeletions } from '../modules/users/services/eraseAccount.js';

const EVERY_MS = 60_000;
const EVERY_HOUR = 60;

async function saveTheDay() {
  const saved = await dailyBackup();
  if (saved) console.log(`✔ Sauvegarde du jour : ${saved.file}${saved.removed ? ` (${saved.removed} ancienne(s) effacée(s))` : ''}`);
}

/**
 * Tâches de fond. Chaque minute : opérations restées en suspens, compteurs à
 * recalculer, suppressions coupées. Chaque heure : la sauvegarde du jour, si
 * elle n'est pas faite.
 */
export function startUpkeep() {
  let minutes = 0;
  const timer = setInterval(() => {
    settlePending().catch((err) => console.error('[opérations]', err));
    flushStaleSeries().catch((err) => console.error('[compteurs]', err));
    if (minutes % EVERY_HOUR === 0) saveTheDay().catch((err) => console.error('[sauvegarde du jour]', err));
    minutes += 1;
    finishDeletions().catch((err) => console.error('[suppression de compte]', err));
  }, EVERY_MS);
  timer.unref();
  return () => clearInterval(timer);
}
