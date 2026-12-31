import { ObjectId } from 'mongodb';
import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { cardSnapshot } from '../../cards/domain/cardSnapshot.js';
import { refreshUserSeriesStatsMany } from '../../series/services/userStats.js';
import { checkBoosters } from './checkBoosters.js';
import { addCopies, loadCard, toDate } from './copies.js';
import { linesValue } from '../domain/batchValue.js';
import { parseVersion } from '../domain/printings.js';

/**
 * POST /api/collection/batches
 * body : { lines: [{ cardId, quantity, version, acquiredAt, note, tags, favoriteIds }], note }
 * Un lot = une validation de la fenêtre d'ajout ; il reste consultable
 * et modifiable après coup (correction, remplacement, suppression).
 */
export async function createBatch({ user, body }) {
  const rawLines = Array.isArray(body?.lines) ? body.lines : [];
  if (!rawLines.length) throw new HttpError(400, 'Aucune carte à ajouter');
  if (rawLines.length > MAX_LINES) throw new HttpError(400, `${MAX_LINES} cartes maximum par lot`);

  const userId = user._id;
  const batchId = new ObjectId();
  const lines = [];
  const touchedSeries = [];

  // Les listes de favoris citées doivent appartenir au collectionneur.
  const ownFavs = new Set((await col.favorites().distinct('_id', { userId })).map(String));

  // Tout est lu et vérifié avant la première écriture : un lot refusé ne laisse rien.
  const planned = [];
  for (const raw of rawLines) {
    const card = await loadCard(raw.cardId, user);
    planned.push({
      raw,
      card,
      version: parseVersion(raw.version, card),
      quantity: Math.max(1, Math.min(99, Number(raw.quantity) || 1)),
      favoriteIds: (Array.isArray(raw.favoriteIds) ? raw.favoriteIds : []).map((f) => oid(f, 'favori')).filter((f) => ownFavs.has(String(f))),
    });
  }
  await checkBoosters(planned);

  for (const { raw, card, version, quantity, favoriteIds } of planned) {
    const lineId = new ObjectId();
    const acquiredAt = toDate(raw.acquiredAt);

    const { previousQuantity } = await addCopies(userId, card, quantity, {
      acquiredAt, note: raw.note ?? null, batchId, lineId, version,
    });

    const tags = Array.isArray(raw.tags) ? raw.tags.map((t) => String(t).slice(0, 40)).slice(0, 20) : [];
    if (tags.length || favoriteIds.length) {
      await col.items().updateOne(
        { userId, cardId: card._id },
        { $addToSet: { tags: { $each: tags }, favoriteIds: { $each: favoriteIds } } },
      );
    }

    lines.push({
      _id: lineId,
      cardId: card._id,
      seriesId: card.seriesId,
      quantity,
      ...(version ? { version } : {}),
      acquiredAt,
      note: raw.note ?? null,
      previousQuantity,
      wasNew: previousQuantity === 0,
      card: cardSnapshot(card),
    });
    touchedSeries.push(card.seriesId);
  }

  const batch = {
    _id: batchId,
    userId,
    createdAt: new Date(),
    note: typeof body.note === 'string' ? body.note.slice(0, 500) : null,
    lines,
    totals: {
      lines: lines.length,
      copies: lines.reduce((s, l) => s + l.quantity, 0),
      newCards: lines.filter((l) => l.wasNew).length,
      valueEur: linesValue(lines),
    },
  };
  await col.batches().insertOne(batch);
  await refreshUserSeriesStatsMany(userId, touchedSeries);

  return batch;
}

// Un lot peut mêler plusieurs séries, chacune bornée par son booster : ce plafond
// ne fait que garder une requête raisonnable.
const MAX_LINES = 200;
