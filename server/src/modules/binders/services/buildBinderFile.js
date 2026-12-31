import { col } from '../../../core/database/collections.js';
import { categoriesById } from '../../categories/services/categoriesCache.js';
import { exportedPrintings } from '../../collection/domain/printings.js';
import { readImageAsBase64 } from '../../media/services/imageStorage.js';
import { loadVisibleSeries } from '../../series/services/loadSeries.js';
import { userStateOf } from '../../series/services/userState.js';
import { BINDER_FORMAT } from '../domain/binderFile.js';

/** Construit le classeur d'une série pour ce collectionneur. */
export async function buildBinder(user, seriesId, { images = false } = {}) {
  const series = await loadVisibleSeries(seriesId, user);
  const state = await userStateOf(user._id, series._id);
  const categories = await categoriesById();
  const category = categories.get(String(series.categoryId));

  const items = await col.items()
    .find({ userId: user._id, seriesId: series._id })
    .sort({ 'card.index': 1 })
    .toArray();
  const favorites = await col.favorites().find({ userId: user._id }, { projection: { name: 1 } }).toArray();
  const favName = new Map(favorites.map((f) => [String(f._id), f.name]));

  const out = {
    format: BINDER_FORMAT,
    exportedAt: new Date().toISOString(),
    series: {
      category: category?.slug ?? null,
      setNumber: series.setNumber,
      language: series.language,
      code: series.code,
      name: series.name,
      totalCards: series.totalCards ?? 0,
      private: !!series.ownerId,
    },
    settings: {
      tracked: !!state?.tracked,
      alias: state?.alias ?? null,
      runs: state?.runs ?? 1,
      runLabels: state?.runLabels ?? {},
      binder: state?.binder ?? null,
      binders: state?.binders ?? {},
      covers: state?.covers ?? {},
      theme: state?.theme ?? null,
      goal: state?.goal ?? null,
      starred: state?.starred ?? [],
      notes: state?.notes ?? null,
    },
    cards: items.map((it) => ({
      ref: it.card?.number ?? null,
      index: it.card?.index ?? null,
      name: it.card?.name ?? null,
      quantity: it.quantity,
      acquiredAt: (it.copies ?? []).map((c) => c.acquiredAt),
      notes: (it.copies ?? []).map((c) => c.note ?? null),
      ...exportedPrintings(it.copies),
      tags: it.tags ?? [],
      favorites: (it.favoriteIds ?? []).map((f) => favName.get(String(f))).filter(Boolean),
    })),
  };

  if (series.ownerId) {
    const cards = await col.cards().find({ seriesId: series._id }).sort({ index: 1 }).toArray();
    out.definition = {
      series: {
        setNumber: series.setNumber,
        code: series.code,
        name: series.name,
        language: series.language,
        printedTotal: series.printedTotal,
        booster: series.booster ?? null,
        goals: series.goals ?? [],
        releaseDate: series.releaseDate,
      },
      cards: await Promise.all(cards.map(async (c) => ({
        index: c.index,
        number: c.number,
        name: c.name,
        rarity: c.rarity,
        illustrator: c.illustrator,
        // Prix source : la majoration se réapplique à l'import.
        priceEur: c.basePriceEur ?? null,
        versions: c.versions ?? [],
        ...(images && c.image ? { imageBase64: (await readImageAsBase64(c.image))?.dataUrl ?? null } : {}),
      }))),
    };
  }
  return { binder: out, series };
}
