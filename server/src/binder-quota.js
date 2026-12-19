import { col } from './db.js';
import { HttpError } from './lib.js';

/**
 * Combien de classeurs un compte peut tenir dans « Mes séries ».
 *
 * Un classeur, c'est une série suivie faite une fois : une série suivie faite
 * trois fois compte pour trois (CLAUDE.md, section 7). L'inscription reste
 * libre ; c'est cette limite qui borne ce qu'un compte occupe.
 *
 * - Par défaut, BINDER_QUOTA_DEFAULT ; le super administrateur change ce
 *   défaut dans l'administration (`settings`, `_id: 'comptes'`).
 * - Il peut aussi fixer la limite d'un compte précis (`users.maxBinders`) ;
 *   `null` revient au défaut.
 * - Seule une **hausse** est refusée : rien de ce qui existe n'est retiré ni
 *   bloqué, même au-dessus de la limite (un défaut abaissé après coup).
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

export async function setDefaultBinderQuota(value) {
  await col.settings().updateOne(
    { _id: SETTINGS_ID },
    { $set: { maxBinders: value, updatedAt: new Date() } },
    { upsert: true },
  );
}

export async function binderQuotaOf(user, fallback) {
  if (Number.isInteger(user?.maxBinders)) return user.maxBinders;
  return fallback ?? defaultBinderQuota();
}

/** Classeurs occupés : Σ runs des séries suivies, sauf `exceptSeriesId`. */
export async function bindersUsed(userId, exceptSeriesId = null) {
  const match = { userId, tracked: true };
  if (exceptSeriesId) match.seriesId = { $ne: exceptSeriesId };
  const [row] = await col.userSeries().aggregate([
    { $match: match },
    { $group: { _id: null, n: { $sum: { $ifNull: ['$runs', 1] } } } },
  ]).toArray();
  return row?.n ?? 0;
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

export async function binderLimits(user) {
  const [used, max] = await Promise.all([bindersUsed(user._id), binderQuotaOf(user)]);
  return { used, max, remaining: Math.max(0, max - used), custom: Number.isInteger(user.maxBinders) };
}

const countOf = (state) => (state?.tracked ? Math.max(1, state.runs ?? 1) : 0);

/**
 * La série `seriesId` peut-elle passer à `next` = { tracked, runs } ?
 * Rend { ok, used, max } ; une baisse ou un statu quo passe toujours.
 */
export async function binderRoom(user, seriesId, next) {
  const state = await col.userSeries().findOne(
    { userId: user._id, seriesId },
    { projection: { tracked: 1, runs: 1 } },
  );
  const before = countOf(state);
  const after = countOf({
    tracked: next.tracked ?? state?.tracked ?? false,
    runs: next.runs ?? state?.runs ?? 1,
  });
  if (after <= before) return { ok: true };
  const [others, max] = await Promise.all([bindersUsed(user._id, seriesId), binderQuotaOf(user)]);
  return { ok: others + after <= max, used: others + before, max, needed: after - before };
}

export function binderLimitMessage({ used, max }) {
  return `Limite de ${max} classeur${max > 1 ? 's' : ''} atteinte (vous en avez ${used}). `
    + 'Retirez une série de « Mes séries » ou faites-en une moins de fois ; pour davantage, adressez-vous à l\'administration.';
}

/** Refuse (409) une hausse qui dépasserait la limite du compte. */
export async function assertBinderRoom(user, seriesId, next) {
  const room = await binderRoom(user, seriesId, next);
  if (!room.ok) throw new HttpError(409, binderLimitMessage(room));
}
