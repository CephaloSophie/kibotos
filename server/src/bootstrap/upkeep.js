import { settlePending } from '../modules/economy/services/wallet.js';
import { flushStaleSeries } from '../modules/series/services/statsQueue.js';
import { finishDeletions } from '../modules/users/services/eraseAccount.js';

const EVERY_MS = 60_000;

/** Tâches de fond, chaque minute : opérations restées en suspens, compteurs à recalculer, suppressions coupées. */
export function startUpkeep() {
  const timer = setInterval(() => {
    settlePending().catch((err) => console.error('[opérations]', err));
    flushStaleSeries().catch((err) => console.error('[compteurs]', err));
    finishDeletions().catch((err) => console.error('[suppression de compte]', err));
  }, EVERY_MS);
  timer.unref();
  return () => clearInterval(timer);
}
