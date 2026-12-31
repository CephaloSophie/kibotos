import { ObjectId } from 'mongodb';
import { bulkWrite } from '../../../core/database/bulkWrite.js';
import { col } from '../../../core/database/collections.js';
import { categoriesById } from '../../categories/services/categoriesCache.js';
import { ensureFavorites } from '../../favorites/services/ensureFavorites.js';
import { visibleSeriesFilter } from '../../series/domain/visibility.js';
import { recomputeUserStats } from '../../series/services/userStats.js';
import { linesValue } from '../domain/batchValue.js';
import { importedItem } from '../domain/importedItem.js';
import { indexCards, resolveRef } from '../domain/importReferences.js';

/** Les cartes que le collectionneur peut citer : celles des séries qu'il voit. */
async function visibleCards(user, { setNumbers, categoryId, seriesId }) {
  const filter = { ...visibleSeriesFilter(user._id) };
  if (seriesId) filter._id = seriesId;
  else if (setNumbers.length) filter.setNumber = { $in: setNumbers };
  if (categoryId) filter.categoryId = categoryId;
  const series = await col.series().find(filter).project({ _id: 1 }).toArray();
  return col.cards().find({ seriesId: { $in: series.map((s) => s._id) } }).toArray();
}

/** Repartir d'une collection vide, **pour ce collectionneur**. */
async function clearCollection(userId) {
  await col.items().deleteMany({ userId });
  await col.batches().deleteMany({ userId });
}

/** Un lot unique, donc l'import reste annulable depuis l'historique. */
const batchOf = (lines, { _id, userId, now, note }) => ({
  _id,
  userId,
  createdAt: now,
  note,
  source: 'import',
  lines,
  totals: {
    lines: lines.length,
    copies: lines.reduce((n, line) => n + line.quantity, 0),
    newCards: lines.filter((line) => line.wasNew).length,
    valueEur: linesValue(lines),
  },
});

/**
 * Charge des cartes possédées dans la collection.
 *
 * @param entries  [{ ref, quantity, acquiredAt?, tags?, favorites?, note? }]
 * @param mode     'merge'   : s'ajoute à l'existant (quantités cumulées)
 *                 'replace' : la collection est remplacée par ce contenu
 *                 'set'     : fixe la quantité des cartes citées, garde le reste
 */
export async function importCollectionEntries(entries, {
  user, mode = 'merge', defaultSet = null, categoryId = null, seriesId = null, favorites = [], batchNote = null,
} = {}) {
  if (!user?._id) throw new Error('importCollectionEntries : collectionneur manquant');
  const userId = user._id;
  const list = (entries ?? []).filter((e) => e && e.ref);
  const nothing = (unknown = []) => ({ added: 0, copies: 0, unknown, mode });

  // « replace » vide la collection même si le contenu reçu est vide : c'est
  // ainsi qu'on repart d'une collection propre.
  if (mode === 'replace') {
    await clearCollection(userId);
    if (!list.length) await recomputeUserStats(userId);
  }
  if (!list.length) return nothing();

  const setNumbers = [...new Set(list.map((e) => e.setNumber).filter(Boolean))];
  const categories = await categoriesById();
  const byRef = indexCards(
    await visibleCards(user, { setNumbers, categoryId, seriesId }),
    (id) => (id ? categories.get(String(id))?.slug : null),
  );
  const favoriteIdOf = await ensureFavorites(userId, favorites);

  const unknown = [];
  const resolved = [];
  for (const entry of list) {
    const card = resolveRef(byRef, entry.ref, entry.setNumber ?? defaultSet, entry.category);
    if (card) resolved.push({ ...entry, card });
    else unknown.push(entry.line ? `ligne ${entry.line} : ${entry.ref}` : entry.ref);
  }
  if (!resolved.length) return nothing(unknown);

  const existing = await col.items().find({ userId, cardId: { $in: resolved.map((r) => r.card._id) } }).toArray();
  const previousOf = new Map(existing.map((item) => [String(item.cardId), item]));

  const batchId = new ObjectId();
  const now = new Date();
  const written = resolved.map((entry) => importedItem(
    entry,
    previousOf.get(String(entry.card._id)),
    (entry.favorites ?? []).map(favoriteIdOf).filter(Boolean),
    { userId, mode, now, batchId },
  ));
  await bulkWrite(col.items(), written.map((w) => w.operation));

  const batch = batchOf(written.map((w) => w.line), {
    _id: batchId, userId, now, note: batchNote ?? `Import de ${resolved.length} carte(s)`,
  });
  await col.batches().insertOne(batch);
  await recomputeUserStats(userId);
  return { added: resolved.length, copies: batch.totals.copies, unknown, mode, batchId: String(batchId) };
}
