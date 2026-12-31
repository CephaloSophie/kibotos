import { ObjectId } from 'mongodb';
import { cardSnapshot } from '../../cards/domain/cardSnapshot.js';
import { MAX_QTY } from './collectionFormat.js';
import { knownPrinting } from './printings.js';

/** Les exemplaires qu'une ligne d'import apporte, un par un, datés ; le dernier jour connu sert aux suivants. */
function newCopies(entry, quantity, { now, batchId, lineId }) {
  const dates = (Array.isArray(entry.acquiredAt) ? entry.acquiredAt : [])
    .map((d) => new Date(d)).filter((d) => !Number.isNaN(d.getTime()));
  const notes = Array.isArray(entry.notes) ? entry.notes : [];
  const versions = Array.isArray(entry.versions) ? entry.versions : [];
  return Array.from({ length: quantity }, (_, k) => ({
    _id: new ObjectId(),
    acquiredAt: dates[k] ?? dates.at(-1) ?? now,
    note: notes[k] ?? null,
    batchId,
    lineId,
    ...knownPrinting(versions[k], entry.card.versions),
  }));
}

const mergedFavorites = (previous, added) => [...new Set([...(previous ?? []), ...added].map(String))].map((id) => new ObjectId(id));

/**
 * Une ligne d'import, traduite en ce qu'il faut écrire : la ligne du lot (même
 * forme que les lots saisis à la main : l'historique sait la relire, la corriger
 * et l'annuler) et la mise à jour de la carte possédée.
 *
 * @param entry     la ligne du fichier, avec sa `card` retrouvée
 * @param previous  la carte déjà possédée, s'il y en a une
 * @param favoriteIds  ses listes de favoris, déjà créées
 */
export function importedItem(entry, previous, favoriteIds, { userId, mode, now, batchId }) {
  const { card } = entry;
  const lineId = new ObjectId();
  const quantity = Math.max(1, Math.min(MAX_QTY, Number(entry.quantity) || 1));
  const added = newCopies(entry, quantity, { now, batchId, lineId });
  const kept = mode === 'set' ? [] : previous?.copies ?? [];
  const copies = [...kept, ...added].sort((a, b) => a.acquiredAt - b.acquiredAt);

  const line = {
    _id: lineId,
    cardId: card._id,
    seriesId: card.seriesId,
    quantity,
    acquiredAt: added[0].acquiredAt,
    note: entry.note ?? null,
    previousQuantity: previous?.quantity ?? 0,
    wasNew: !previous,
    card: cardSnapshot(card),
  };

  const operation = {
    updateOne: {
      filter: { userId, cardId: card._id },
      update: {
        $set: {
          userId,
          cardId: card._id,
          seriesId: card.seriesId,
          categoryId: card.categoryId ?? null,
          setNumber: card.setNumber,
          card: cardSnapshot(card),
          copies,
          quantity: copies.length,
          firstAcquiredAt: copies[0].acquiredAt,
          lastAcquiredAt: copies.at(-1).acquiredAt,
          tags: [...new Set([...(previous?.tags ?? []), ...(entry.tags ?? [])])],
          note: entry.note ?? previous?.note ?? null,
          updatedAt: now,
          ...(favoriteIds.length ? { favoriteIds: mergedFavorites(previous?.favoriteIds, favoriteIds) } : {}),
        },
        $setOnInsert: { createdAt: now, ...(favoriteIds.length ? {} : { favoriteIds: [] }) },
      },
      upsert: true,
    },
  };
  return { line, operation };
}
