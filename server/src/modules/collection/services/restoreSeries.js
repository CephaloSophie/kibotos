import { col } from '../../../core/database/collections.js';
import { binderSettings } from '../../binders/domain/binderSettings.js';
import { binderLimitMessage, binderRoom } from '../../binders/services/binderQuota.js';
import { categoriesById } from '../../categories/services/categoriesCache.js';
import { seriesMirror, USER_SERIES_DEFAULTS } from '../../series/domain/userSeries.js';
import { visibleSeriesFilter } from '../../series/domain/visibility.js';

async function findSeries(line, { user, slugToId }) {
  const filter = { ...visibleSeriesFilter(user._id), setNumber: String(line.setNumber) };
  if (line.language) filter.language = String(line.language).toUpperCase();
  if (line.category && slugToId.has(line.category)) filter.categoryId = slugToId.get(line.category);
  return col.series().findOne(filter, { projection: { categoryId: 1, name: 1, setNumber: 1, code: 1, language: 1, totalCards: 1, ownerId: 1, goals: 1 } });
}

/**
 * Rend à chaque série du fichier son suivi et ses classeurs. Un classeur déjà
 * réglé dans le compte garde ses réglages, sauf s'il s'agit de tout remplacer :
 * recharger une vieille sauvegarde ne défait pas un rangement fait depuis.
 * Rend les séries que la limite de classeurs du compte n'a pas laissé suivre.
 */
export async function restoreSeries(lines, { user, replace }) {
  const slugToId = new Map([...(await categoriesById()).values()].map((c) => [c.slug, c._id]));
  const now = new Date();
  const warnings = [];
  for (const line of lines) {
    if (!line?.setNumber) continue;
    const series = await findSeries(line, { user, slugToId });
    if (!series) continue;
    const mine = { userId: user._id, seriesId: series._id };
    const before = await col.userSeries().findOne(mine, { projection: { tracked: 1 } });
    const { tracked: _t, ...settings } = line.settings && (replace || !before?.tracked) ? binderSettings(line.settings, series) : {};

    // Les cartes sont rentrées ; le suivi ne reprend que dans la limite de classeurs du compte.
    let tracked = !!line.tracked;
    if (tracked) {
      const room = await binderRoom(user, series._id, { tracked: true, runs: settings.runs });
      if (!room.ok) {
        tracked = false;
        warnings.push(`« ${series.name} » n'est pas suivie : ${binderLimitMessage(room)}`);
      }
    }
    const set = { ...settings, tracked, trackedAt: tracked ? now : null, updatedAt: now };
    const onInsert = Object.fromEntries(Object.entries({ ...USER_SERIES_DEFAULTS, ...seriesMirror(series), createdAt: now }).filter(([key]) => !(key in set)));
    await col.userSeries().updateOne(mine, { $set: set, $setOnInsert: onInsert }, { upsert: true });
  }
  return warnings;
}
