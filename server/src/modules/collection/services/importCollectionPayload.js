import { col } from '../../../core/database/collections.js';
import { binderLimitMessage, binderRoom } from '../../binders/services/binderQuota.js';
import { categoriesById } from '../../categories/services/categoriesCache.js';
import { USER_SERIES_DEFAULTS } from '../../series/domain/userSeries.js';
import { visibleSeriesFilter } from '../../series/domain/visibility.js';
import { recomputeUserStats } from '../../series/services/userStats.js';
import { validateCollectionPayload } from '../domain/collectionFormat.js';
import { importCollectionEntries } from './importCollectionEntries.js';

// Réglages par défaut, sans le suivi : il est posé à part par l'import.
const { tracked: _t, trackedAt: _ta, ...UNTRACKED_DEFAULTS } = USER_SERIES_DEFAULTS;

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

  // Rétablit le suivi des séries tel qu'il était à l'export.
  const categories = await categoriesById();
  const slugToId = new Map([...categories.values()].map((c) => [c.slug, c._id]));
  const now = new Date();
  for (const s of payload.series ?? []) {
    if (!s?.setNumber) continue;
    const filter = { ...visibleSeriesFilter(user._id), setNumber: String(s.setNumber) };
    if (s.language) filter.language = String(s.language).toUpperCase();
    if (s.category && slugToId.has(s.category)) filter.categoryId = slugToId.get(s.category);
    const series = await col.series().findOne(filter, { projection: { _id: 1, categoryId: 1, name: 1, setNumber: 1, code: 1, language: 1, totalCards: 1, ownerId: 1 } });
    if (!series) continue;
    // Les cartes sont rentrées ; le suivi ne reprend que dans la limite de classeurs du compte.
    let tracked = !!s.tracked;
    if (tracked) {
      const room = await binderRoom(user, series._id, { tracked: true });
      if (!room.ok) {
        tracked = false;
        warnings.push(`« ${series.name} » n'est pas suivie : ${binderLimitMessage(room)}`);
      }
    }
    await col.userSeries().updateOne(
      { userId: user._id, seriesId: series._id },
      {
        $set: { tracked, trackedAt: tracked ? now : null, updatedAt: now },
        $setOnInsert: {
          ...UNTRACKED_DEFAULTS,
          categoryId: series.categoryId ?? null, name: series.name, setNumber: series.setNumber,
          code: series.code ?? null, language: series.language ?? null, totalCards: series.totalCards ?? 0,
          custom: !!series.ownerId, createdAt: now,
        },
      },
      { upsert: true },
    );
  }
  await recomputeUserStats(user._id);
  return { ...result, warnings };
}
