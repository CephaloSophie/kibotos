import { settlePending } from '../modules/economy/services/wallet.js';
import { flushStaleSeries } from '../modules/series/services/statsQueue.js';

const EVERY_MS = 60_000;

/** Tâches de fond, chaque minute : opérations restées en suspens, compteurs à recalculer. */
export function startUpkeep() {
  const timer = setInterval(() => {
    settlePending().catch((err) => console.error('[opérations]', err));
    flushStaleSeries().catch((err) => console.error('[compteurs]', err));
  }, EVERY_MS);
  timer.unref();
  return () => clearInterval(timer);
}
