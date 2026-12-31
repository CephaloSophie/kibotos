import { ObjectId } from 'mongodb';
import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { cardSnapshot } from '../../cards/domain/cardSnapshot.js';
import { canSeeCard } from '../../series/domain/visibility.js';
import { countPrintings, knownPrinting, parseVersion, splitCopies } from '../domain/printings.js';

/**
 * Primitives d'écriture de la collection.
 *
 * Tout ce qui fait varier le nombre d'exemplaires passe par ici : ajout,
 * retrait, lots, échanges, dons, ventes, régularisations d'inventaire. Une
 * seule implémentation, donc une seule définition de ce que vaut un
 * exemplaire et de la façon dont les dates sont tenues.
 *
 * Chaque fonction reçoit le collectionneur (`userId`) : une ligne de
 * collection n'est jamais lue ni écrite hors de son propriétaire.
 */
export const toDate = (value, fallback = new Date()) => {
  if (!value) return fallback;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? fallback : d;
};

export function recompute(item) {
  const copies = (item.copies ?? []).slice().sort((a, b) => a.acquiredAt - b.acquiredAt);
  return {
    copies,
    quantity: copies.length,
    firstAcquiredAt: copies.length ? copies[0].acquiredAt : null,
    lastAcquiredAt: copies.length ? copies[copies.length - 1].acquiredAt : null,
    updatedAt: new Date(),
  };
}

/** Écrit l'item recalculé, ou le supprime s'il ne reste aucun exemplaire. */
export async function persist(item) {
  const next = recompute(item);
  if (next.quantity === 0) {
    await col.items().deleteOne({ _id: item._id, userId: item.userId });
    return null;
  }
  await col.items().updateOne({ _id: item._id, userId: item.userId }, { $set: next });
  return { ...item, ...next };
}

/** Une carte que le collectionneur a le droit de voir (catalogue publié ou sa série privée). */
export async function loadCard(cardId, user) {
  const card = await col.cards().findOne({ _id: oid(cardId, 'carte') });
  if (!canSeeCard(card, user)) throw new HttpError(404, 'Carte introuvable');
  return card;
}

export const findItem = (userId, cardId) => col.items().findOne({ userId, cardId });

/** Range des exemplaires dans la ligne de la carte, créée au besoin avec ce que `known` en sait. */
async function putCopies(userId, card, copies, known = {}) {
  const existing = await findItem(userId, card._id);
  if (existing) {
    const saved = await persist({ ...existing, copies: [...(existing.copies ?? []), ...copies] });
    return { item: saved, created: false, previousQuantity: existing.quantity };
  }

  const doc = {
    userId,
    cardId: card._id,
    seriesId: card.seriesId,
    categoryId: card.categoryId ?? null,
    setNumber: card.setNumber,
    card: cardSnapshot(card),
    tags: [],
    favoriteIds: [],
    note: null,
    ...known,
    createdAt: new Date(),
    ...recompute({ copies }),
  };
  const { insertedId } = await col.items().insertOne(doc);
  return { item: { _id: insertedId, ...doc }, created: true, previousQuantity: 0 };
}

/**
 * Ajoute `quantity` exemplaires d'une carte, en créant la ligne au besoin.
 * `version` : leur tirage à tous ; `versions` : un par un (un tirage que la
 * carte n'a plus redevient non précisé).
 */
export async function addCopies(userId, card, quantity, {
  acquiredAt, note, batchId, lineId, movementId, version, versions,
} = {}) {
  const qty = Math.max(1, Math.min(999, Number(quantity) || 1));
  const date = toDate(acquiredAt);
  const printing = parseVersion(version, card);
  const copies = Array.from({ length: qty }, (_, k) => ({
    _id: new ObjectId(),
    acquiredAt: date,
    note: note ?? null,
    batchId: batchId ?? null,
    lineId: lineId ?? null,
    movementId: movementId ?? null,
    ...knownPrinting(printing ?? versions?.[k], card.versions),
  }));
  return putCopies(userId, card, copies);
}

/**
 * Remet des exemplaires tels que `removeCopies` les a rendus : leur date, leur
 * note, leur tirage. `lost` : ce que la ligne disparue portait.
 */
export async function giveBack(userId, card, removed, lost = null) {
  const copies = removed.map(({ version, ...copy }) => ({ ...copy, ...knownPrinting(version, card.versions) }));
  if (!lost) return putCopies(userId, card, copies);
  // Une liste de favoris supprimée entre-temps ne revient pas.
  const favoriteIds = await col.favorites().distinct('_id', { userId, _id: { $in: lost.favoriteIds } });
  return putCopies(userId, card, copies, { ...lost, favoriteIds });
}

/** Retire les exemplaires issus d'une ligne de lot donnée, et les rend. */
export async function removeCopiesOfLine(userId, cardId, batchId, lineId) {
  const item = await findItem(userId, cardId);
  if (!item) return [];
  const ofLine = (c) => String(c.batchId) === String(batchId) && String(c.lineId) === String(lineId);
  const removed = (item.copies ?? []).filter(ofLine);
  if (removed.length) await persist({ ...item, copies: item.copies.filter((c) => !ofLine(c)) });
  return removed;
}

/**
 * Retire `quantity` exemplaires d'une carte, **en commençant par les plus
 * récents** (`splitCopies`).
 *
 * C'est l'ordre naturel : le premier exemplaire obtenu est celui qui garnit le
 * classeur, les suivants sont les doubles dont on se sépare. Céder une carte
 * ne vide donc jamais le classeur tant qu'il reste un double.
 * `version` : le tirage qui part, s'il est dit ; `movementId` : voir `splitCopies`.
 *
 * @returns `removed`, les exemplaires partis, et `lost`, ce que la ligne portait si le dernier
 *          est parti avec elle : de quoi tout remettre (`giveBack`)
 */
export async function removeCopies(userId, cardId, quantity = 1, { version = null, movementId = null } = {}) {
  const item = await findItem(userId, oid(cardId, 'carte'));
  if (!item || !item.quantity) throw new HttpError(400, 'Cette carte n\'est pas dans votre collection');

  const qty = Math.max(1, Math.min(999, Number(quantity) || 1));
  if (qty > item.quantity) {
    throw new HttpError(400, `Vous n'avez que ${item.quantity} exemplaire(s) de cette carte`);
  }
  const ofThisPrinting = version === null ? qty : countPrintings(item.copies, item.card?.versions)[version] ?? 0;
  if (qty > ofThisPrinting) {
    throw new HttpError(400, `Vous n'avez que ${ofThisPrinting} exemplaire(s) « ${version} » de cette carte`);
  }

  const { kept, removed } = splitCopies(item.copies, item.card?.versions, qty, { version, movementId });
  const saved = await persist({ ...item, copies: kept });
  const { tags = [], favoriteIds = [], note = null } = item;
  return { item: saved, removed, lost: saved ? null : { tags, favoriteIds, note } };
}
