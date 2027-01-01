import { recomputeUserStats } from '../../series/services/userStats.js';
import { validateCollectionPayload } from '../domain/collectionFormat.js';
import { importCollectionEntries } from './importCollectionEntries.js';
import { restoreSeries } from './restoreSeries.js';

/** Charge un fichier de cartes possédées, après contrôle strict du format. */
export async function importCollectionPayload(payload, { user, mode = 'merge', categoryId = null } = {}) {
  const { entries, warnings } = validateCollectionPayload(payload);

  const result = await importCollectionEntries(entries, {
    user,
    mode,
    categoryId,
    favorites: payload.favorites ?? [],
    batchNote: `Import de collection du ${new Date().toLocaleDateString('fr-FR')}`,
  });

  warnings.push(...await restoreSeries(payload.series ?? [], { user, replace: mode === 'replace' }));
  await recomputeUserStats(user._id);
  return { ...result, warnings };
}
