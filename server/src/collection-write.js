import { ObjectId } from 'mongodb';
import { col } from './db.js';
import { HttpError, cardSnapshot, oid } from './lib.js';
import { canSeeCard } from './access.js';
import { printingOf } from './goals.js';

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

/** Un tirage de cette carte (« Reverse »), ou null : non précisé, la carte ordinaire. */
export function parseVersion(raw, card) {
  if (raw === undefined || raw === null || raw === '') return null;
  const version = String(raw);
  if (!(card.versions ?? []).includes(version)) {
    const known = (card.versions ?? []).join(', ');
    throw new HttpError(400, `« ${card.name} » n'existe pas en « ${version.slice(0, 40)} »${known ? ` : ${known}` : ''}`);
  }
  return version;
}

/**
 * Dit combien d'exemplaires détenus sont de tel tirage : `{ Reverse: 1 }`.
 * Les tirages non cités gardent ce qui reste. Un exemplaire déjà du bon tirage
 * n'est pas touché ; il en faut d'autres : les plus récents non précisés
 * d'abord, puis ceux d'un tirage qui en a trop.
 */
export function assignVersions(copies, card, wanted) {
  if (!wanted || typeof wanted !== 'object' || Array.isArray(wanted)) {
    throw new HttpError(400, '« versions » doit être un objet { tirage: nombre }');
  }
  const counts = new Map();
  for (const [name, raw] of Object.entries(wanted)) {
    const version = parseVersion(name, card);
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 0 || n > 999) throw new HttpError(400, `${name} : nombre entier attendu`);
    counts.set(version, n);
  }
  const asked = [...counts.values()].reduce((a, b) => a + b, 0);
  if (asked > copies.length) {
    throw new HttpError(400, `Vous n'avez que ${copies.length} exemplaire(s) de cette carte, ${asked} demandés`);
  }

  const next = copies.slice().sort((a, b) => a.acquiredAt - b.acquiredAt).map((c) => ({ ...c }));
  const left = new Map(counts);
  const free = [];
  for (const c of next) {
    const is = printingOf(c, card.versions);
    if (left.get(is) > 0) left.set(is, left.get(is) - 1);
    else free.push(c);
  }
  free.sort((a, b) => (a.version ? 1 : 0) - (b.version ? 1 : 0) || b.acquiredAt - a.acquiredAt);
  for (const [version, n] of left) {
    for (const c of free.splice(0, n)) c.version = version;
  }
  // Ce qui n'est pas pris et portait un tirage compté redevient « non précisé ».
  for (const c of free) if (counts.has(c.version)) c.version = null;
  return next;
}

/**
 * Sépare les exemplaires qu'on garde de ceux qu'on cède, **en commençant par
 * les plus récents**. Quand des tirages sont précisés, on cède d'abord un
 * tirage détenu en double : donner une carte ne fait pas perdre la reverse
 * d'un master set tant qu'il reste une carte ordinaire en trop.
 */
export function splitCopies(copies, cardVersions, quantity) {
  const kept = (copies ?? []).slice().sort((a, b) => a.acquiredAt - b.acquiredAt);
  const held = new Map();
  for (const c of kept) held.set(printingOf(c, cardVersions), (held.get(printingOf(c, cardVersions)) ?? 0) + 1);
  const removed = [];
  while (removed.length < quantity && kept.length) {
    let at = kept.findLastIndex((c) => held.get(printingOf(c, cardVersions)) > 1);
    if (at < 0) at = kept.length - 1;
    const [gone] = kept.splice(at, 1);
    held.set(printingOf(gone, cardVersions), held.get(printingOf(gone, cardVersions)) - 1);
    removed.unshift(gone);
  }
  return { kept, removed };
}

/**
 * Ajoute `quantity` exemplaires d'une carte, en créant la ligne au besoin.
 * `version` : leur tirage à tous ; `versions` : un par un, quand on remet des
 * exemplaires qu'on avait retirés (un tirage disparu depuis redevient non précisé).
 */
export async function addCopies(userId, card, quantity, { acquiredAt, note, batchId, lineId, movementId, version, versions } = {}) {
  const qty = Math.max(1, Math.min(999, Number(quantity) || 1));
  const date = toDate(acquiredAt);
  const printing = parseVersion(version, card);
  const printingAt = (k) => printing ?? ((card.versions ?? []).includes(versions?.[k]) ? versions[k] : null);
  const copies = Array.from({ length: qty }, (_, k) => ({
    _id: new ObjectId(),
    acquiredAt: date,
    note: note ?? null,
    batchId: batchId ?? null,
    lineId: lineId ?? null,
    movementId: movementId ?? null,
    ...(printingAt(k) ? { version: printingAt(k) } : {}),
  }));

  const existing = await findItem(userId, card._id);
  if (existing) {
    const merged = { ...existing, copies: [...(existing.copies ?? []), ...copies] };
    const saved = await persist(merged);
    return { item: saved, created: false, previousQuantity: existing.quantity };
  }

  const now = new Date();
  const base = recompute({ copies });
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
    createdAt: now,
    ...base,
  };
  const { insertedId } = await col.items().insertOne(doc);
  return { item: { _id: insertedId, ...doc }, created: true, previousQuantity: 0 };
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
 */
export async function removeCopies(userId, cardId, quantity = 1) {
  const item = await findItem(userId, oid(cardId, 'carte'));
  if (!item || !item.quantity) throw new HttpError(400, 'Cette carte n\'est pas dans votre collection');

  const qty = Math.max(1, Math.min(999, Number(quantity) || 1));
  if (qty > item.quantity) {
    throw new HttpError(400, `Vous n'avez que ${item.quantity} exemplaire(s) de cette carte`);
  }

  const { kept, removed } = splitCopies(item.copies, item.card?.versions, qty);
  const saved = await persist({ ...item, copies: kept });
  return { item: saved, removed, previousQuantity: item.quantity, snapshot: item.card };
}
