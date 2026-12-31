import { col } from '../../../core/database/collections.js';
import { refreshSeriesTotals } from './catalogStats.js';
import { recomputeSeriesForAllUsers } from './userStats.js';

/**
 * Recalcul différé des compteurs après une retouche du catalogue.
 *
 * Corriger cent prix d'une série suivie par des milliers de comptes lançait
 * cent recalculs complets. Une série retouchée est marquée (`series.statsStale`),
 * puis recalculée une seule fois quelques secondes après la dernière retouche.
 * La marque vit en base : un arrêt entre les deux se rattrape au démarrage.
 */
const DELAY_MS = 3000;
let timer = null;
let running = Promise.resolve();

/** À appeler après une écriture : les totaux de la série tout de suite, les collectionneurs bientôt. */
export async function markSeriesStale(seriesId) {
  await refreshSeriesTotals(seriesId);
  await col.series().updateOne({ _id: seriesId }, { $set: { statsStale: true } });
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    flushStaleSeries().catch((err) => console.error('[compteurs]', err));
  }, DELAY_MS);
  timer.unref();
}

async function drain() {
  let done = 0;
  for (;;) {
    // La marque part avant le calcul : une retouche pendant celui-ci la repose.
    const series = await col.series().findOneAndUpdate(
      { statsStale: true }, { $unset: { statsStale: '' } }, { projection: { _id: 1 } },
    );
    if (!series) return done;
    try {
      await recomputeSeriesForAllUsers(series._id);
    } catch (err) {
      await col.series().updateOne({ _id: series._id }, { $set: { statsStale: true } });
      throw err;
    }
    done += 1;
  }
}

/** Recalcule tout ce qui attend ; un seul passage à la fois. */
export function flushStaleSeries() {
  if (timer) { clearTimeout(timer); timer = null; }
  const next = running.then(drain);
  running = next.catch(() => {});
  return next;
}
