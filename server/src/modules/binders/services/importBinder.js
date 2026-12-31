import { invalidateStats } from '../../../core/cache/statsCache.js';
import { col } from '../../../core/database/collections.js';
import { importCollectionEntries } from '../../collection/services/importCollectionEntries.js';
import { seriesMirror, USER_SERIES_DEFAULTS } from '../../series/domain/userSeries.js';
import { refreshUserSeriesStats } from '../../series/services/userStats.js';
import { binderEntries } from '../domain/binderEntries.js';
import { validateBinder } from '../domain/binderFile.js';
import { binderSettings } from '../domain/binderSettings.js';
import { binderLimitMessage, binderRoom } from './binderQuota.js';
import { resolveBinderSeries } from './resolveBinderSeries.js';

/** Fait entrer les cartes du classeur dans la collection, en un lot annulable. */
async function addBinderCards(payload, series, { user, mode }) {
  const setNumber = String(payload.series.setNumber);
  const [cards, items] = await Promise.all([
    col.cards().find({ seriesId: series._id }, { projection: { _id: 1, index: 1, number: 1 } }).toArray(),
    col.items().find({ userId: user._id, seriesId: series._id }, { projection: { cardId: 1, quantity: 1 } }).toArray(),
  ]);
  const owned = new Map(items.map((item) => [String(item.cardId), item.quantity]));
  const { entries, unknown } = binderEntries(payload.cards, {
    cards, mode, setNumber, quantityOf: (cardId) => owned.get(String(cardId)) ?? 0,
  });
  if (!entries.length) return { added: 0, copies: 0, unknown };

  const result = await importCollectionEntries(entries, {
    user,
    mode: 'merge',
    categoryId: series.categoryId,
    seriesId: series._id,
    defaultSet: setNumber,
    favorites: [...new Set(entries.flatMap((entry) => entry.favorites))].map((name) => ({ name })),
    batchNote: `Classeur « ${series.name} »`,
  });
  return { added: result.added, copies: result.copies, unknown: [...unknown, ...result.unknown] };
}

/**
 * Applique les réglages du classeur. Les cartes entrent toujours ; le suivi,
 * seulement si les classeurs du compte le permettent : sinon, `warning` le dit.
 */
async function applySettings(settings, series, user) {
  const now = new Date();
  const set = { ...seriesMirror(series), ...binderSettings(settings, series), updatedAt: now };
  let warning = null;
  if (set.tracked) {
    const room = await binderRoom(user, series._id, { tracked: true, runs: set.runs });
    if (room.ok) set.trackedAt = now;
    else { set.tracked = false; warning = binderLimitMessage(room); }
  }
  const defaults = Object.fromEntries(Object.entries(USER_SERIES_DEFAULTS).filter(([key]) => !(key in set)));
  await col.userSeries().updateOne(
    { userId: user._id, seriesId: series._id },
    { $set: set, $setOnInsert: { ...defaults, createdAt: now } },
    { upsert: true },
  );
  return { tracked: set.tracked, warning };
}

/**
 * Charge un classeur `kibotos-binder/1` : sa série (recréée si elle est privée
 * et absente), ses cartes et ses réglages.
 *
 * `mode=merge` (par défaut) complète jusqu'à la quantité du fichier ;
 * `mode=add` ajoute ses exemplaires à ceux déjà détenus.
 */
export async function importBinder({ user, scope, query, body }) {
  const payload = body?.binder ?? body;
  validateBinder(payload);
  const mode = body?.mode === 'add' || query.mode === 'add' ? 'add' : 'merge';

  const { series, created } = await resolveBinderSeries(payload, { user, activeCategoryId: scope.categoryId });
  const { added, copies, unknown } = await addBinderCards(payload, series, { user, mode });
  const { tracked, warning } = await applySettings(payload.settings, series, user);
  await refreshUserSeriesStats(user._id, series._id);
  invalidateStats(user._id);

  return {
    seriesId: series._id,
    seriesName: series.name,
    createdSeries: created,
    mode,
    cards: added,
    copies,
    unknown,
    tracked,
    ...(warning ? { warning } : {}),
  };
}
