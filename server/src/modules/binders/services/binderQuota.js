import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { current } from '../../economy/services/publication.js';
import { isVip, walletOf } from '../../economy/services/wallet.js';

/**
 * Combien de classeurs un compte peut tenir dans « Mes séries », et de
 * quelle taille.
 *
 * Un classeur, c'est une série suivie faite une fois : une série suivie faite
 * trois fois compte pour trois (CLAUDE.md, section 7). Chacun occupe un
 * **emplacement**, dont la capacité (`null` : sans limite) doit contenir
 * toutes les cartes de la série.
 *
 * Les emplacements d'un compte :
 * - ceux du compte gratuit : `accounts.freeBinders`, publié par le back-office,
 *   ou `users.maxBinders` si sa limite est réglée à part (alors sans limite de
 *   cartes : ces accords datent d'avant les capacités) ; sans publication,
 *   l'ancien défaut (`settings`, `_id: 'comptes'`), sinon BINDER_QUOTA_DEFAULT ;
 * - ceux du VIP, tant qu'il court ;
 * - ceux obtenus : achetés, convertis, offerts.
 *
 * Rien ne s'affecte à la main : le plus de classeurs possible trouve place. Et
 * seule une **aggravation** est refusée : rien de ce qui existe n'est retiré,
 * même au-dessus de la limite (défaut abaissé, VIP terminé, série agrandie).
 */
export const BINDER_QUOTA_DEFAULT = 3;
export const BINDER_QUOTA_MAX = 1000;
const SETTINGS_ID = 'comptes';

/** Un nombre de classeurs : entier de 1 à BINDER_QUOTA_MAX ; `null` si `allowNull` et vide. */
export function parseBinderQuota(raw, { allowNull = false } = {}) {
  if (allowNull && (raw === null || raw === '')) return null;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > BINDER_QUOTA_MAX) {
    throw new HttpError(400, `Le nombre de classeurs doit être un entier de 1 à ${BINDER_QUOTA_MAX}`);
  }
  return n;
}

export async function defaultBinderQuota() {
  const s = await col.settings().findOne({ _id: SETTINGS_ID }, { projection: { maxBinders: 1 } });
  return Number.isInteger(s?.maxBinders) ? s.maxBinders : BINDER_QUOTA_DEFAULT;
}

/** Classeurs occupés par plusieurs comptes à la fois (liste de l'administration). */
export async function bindersUsedBy(userIds) {
  if (!userIds.length) return new Map();
  const rows = await col.userSeries().aggregate([
    { $match: { userId: { $in: userIds }, tracked: true } },
    { $group: { _id: '$userId', n: { $sum: { $ifNull: ['$runs', 1] } } } },
  ]).toArray();
  return new Map(rows.map((r) => [String(r._id), r.n]));
}

/** Les emplacements d'un compte : `[{ capacity, source, name }]`. */
export async function binderSlots(user) {
  const accounts = current()?.accounts;
  const custom = Number.isInteger(user.maxBinders);
  const [wallet, fallback] = await Promise.all([
    walletOf(user._id),
    custom || accounts ? null : defaultBinderQuota(),
  ]);
  const free = custom ? user.maxBinders : accounts?.freeBinders ?? fallback;
  const freeCapacity = custom ? null : accounts?.freeBinderCapacity ?? null;
  const vip = isVip(wallet) ? accounts?.vipExtraBinders ?? 0 : 0;
  return [
    ...Array.from({ length: free }, () => ({ capacity: freeCapacity, source: 'compte', name: null })),
    ...Array.from({ length: vip }, () => ({ capacity: null, source: 'vip', name: null })),
    ...wallet.binders.map((b) => ({ capacity: b.capacity, source: b.source, name: b.name })),
  ];
}

const ascending = (a, b) => (a ?? Infinity) - (b ?? Infinity);

/**
 * Combien de classeurs restent sans emplacement. Capacités et tailles
 * croissantes, chaque emplacement prend la plus petite série qui attend : c'est
 * le placement qui en case le plus.
 */
export function unplacedCount(capacities, sizes) {
  const waiting = [...sizes].sort(ascending);
  let placed = 0;
  for (const capacity of [...capacities].sort(ascending)) {
    if (placed < waiting.length && (capacity === null || capacity >= waiting[placed])) placed += 1;
  }
  return waiting.length - placed;
}

const trackedStates = (userId) => col.userSeries()
  .find({ userId, tracked: true }, { projection: { seriesId: 1, runs: 1, totalCards: 1 } }).toArray();

/** Une taille par classeur : une série faite trois fois en donne trois. */
const sizesOf = (states) => states.flatMap((s) => Array.from({ length: Math.max(1, s.runs ?? 1) }, () => s.totalCards ?? 0));

export async function binderLimits(user) {
  const [states, slots] = await Promise.all([trackedStates(user._id), binderSlots(user)]);
  const used = sizesOf(states).length;
  return {
    used,
    max: slots.length,
    remaining: Math.max(0, slots.length - used),
    custom: Number.isInteger(user.maxBinders),
    slots,
  };
}

/** Classeurs sans emplacement aujourd'hui : à relever **avant** un import qui peut agrandir une série. */
export async function unplacedOf(user) {
  const [states, slots] = await Promise.all([trackedStates(user._id), binderSlots(user)]);
  return unplacedCount(slots.map((s) => s.capacity), sizesOf(states));
}

/**
 * La série peut-elle passer à `next` = { tracked, runs, cards } ? Le seul
 * endroit qui en décide : réglages, création, imports, carte ajoutée.
 *
 * @param {object} next         ce qui change ; `cards` : la nouvelle taille de la série
 * @param {number} [reference]  classeurs sans emplacement avant le geste, si la série a déjà changé
 */
export async function binderRoom(user, seriesId, next, reference = null) {
  const [states, slots, series] = await Promise.all([
    trackedStates(user._id),
    binderSlots(user),
    next.cards === undefined ? col.series().findOne({ _id: seriesId }, { projection: { totalCards: 1 } }) : null,
  ]);
  const same = (s) => String(s.seriesId) === String(seriesId);
  let state = states.find(same);
  if (!state) state = await col.userSeries().findOne({ userId: user._id, seriesId }, { projection: { runs: 1, tracked: 1 } });
  const wasTracked = states.some(same);

  const cards = next.cards ?? series?.totalCards ?? 0;
  const after = states.filter((s) => !same(s));
  if (next.tracked ?? wasTracked) after.push({ runs: next.runs ?? state?.runs ?? 1, totalCards: cards });

  const capacities = slots.map((s) => s.capacity);
  const before = reference ?? unplacedCount(capacities, sizesOf(states));
  const used = sizesOf(states).length;
  const wanted = sizesOf(after).length;
  return {
    ok: unplacedCount(capacities, sizesOf(after)) <= before,
    used,
    max: slots.length,
    cards,
    // Assez de classeurs, mais trop petits : le message n'est pas le même.
    tooSmall: wanted <= slots.length,
  };
}

export function binderLimitMessage({ used, max, cards, tooSmall }) {
  if (tooSmall) {
    return `Aucun de vos classeurs libres ne contient ${cards} cartes. `
      + 'Il vous faut un classeur plus grand, ou libérer celui d\'une autre série.';
  }
  return `Limite de ${max} classeur${max > 1 ? 's' : ''} atteinte (vous en avez ${used}). `
    + 'Retirez une série de « Mes séries », faites-en une moins de fois, ou obtenez un classeur de plus.';
}

/** Refuse (409) un changement qui laisserait un classeur de plus sans emplacement. */
export async function assertBinderRoom(user, seriesId, next) {
  const room = await binderRoom(user, seriesId, next);
  if (!room.ok) throw new HttpError(409, binderLimitMessage(room));
}
