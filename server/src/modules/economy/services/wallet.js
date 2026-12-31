import { ObjectId } from 'mongodb';
import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { dayOf } from '../domain/days.js';

/**
 * Le portefeuille d'un compte : diamants, jours VIP, scans achetés, classeurs
 * obtenus. **Un seul document par compte** (`wallets`).
 *
 * MongoDB tourne sans transaction : débiter et livrer doivent tenir dans une
 * seule écriture, sinon un arrêt entre les deux ferait payer sans livrer.
 *
 * Chaque opération suit le même chemin :
 *   1. `walletOps` reçoit la ligne `pending`, avec tout son effet figé ;
 *   2. le portefeuille change en une écriture, qui inscrit aussi `opId` ;
 *   3. la ligne passe à `done`, et les chiffres du jour s'incrémentent.
 * Le même `opId` rejoué ne s'applique jamais deux fois : l'étape 2 l'exige.
 */
const OPS_KEPT = 200;
export const MAX_BINDERS = 500;
const PENDING_GRACE_MS = 60_000;
const OP_ID = /^[A-Za-z0-9:_-]{8,80}$/;

const EMPTY = {
  diamonds: 0, vipUntil: null, scanCredits: 0, binders: [], purchased: {},
  lastDailyDay: null, streak: 0, ops: [], scanOps: [],
};

export async function ensureWallet(userId) {
  const now = new Date();
  try {
    await col.wallets().updateOne(
      { userId },
      { $setOnInsert: { ...EMPTY, createdAt: now, updatedAt: now } },
      { upsert: true },
    );
  } catch (err) {
    // Deux premières opérations simultanées : l'autre vient de le créer.
    if (err?.code !== 11000) throw err;
  }
}

/** Le portefeuille, ou un portefeuille vide pour un compte qui n'en a pas encore. */
export async function walletOf(userId) {
  return await col.wallets().findOne({ userId }) ?? { userId, ...EMPTY };
}

export const isVip = (wallet, now = new Date()) => !!wallet?.vipUntil && wallet.vipUntil > now;

/** Identifiant d'opération fourni par le client : un par geste, gardé pour ses nouveaux essais. */
export function parseOpId(raw) {
  if (typeof raw !== 'string' || !OP_ID.test(raw)) throw new HttpError(400, 'Identifiant d\'opération invalide');
  return raw;
}

export function refusal(status, message, code) {
  const err = new HttpError(status, message);
  err.code = code;
  return err;
}

function guardFilter(userId, opId, effect) {
  const and = [];
  if (effect.diamonds < 0) and.push({ diamonds: { $gte: -effect.diamonds } });
  // Un champ absent n'est pas « inférieur » pour Mongo : le premier achat doit passer.
  if (effect.offerId && effect.maxPerPlayer) {
    const key = `purchased.${effect.offerId}`;
    and.push({ $or: [{ [key]: { $exists: false } }, { [key]: { $lt: effect.maxPerPlayer } }] });
  }
  if (effect.binders.length) and.push({ [`binders.${MAX_BINDERS - effect.binders.length}`]: { $exists: false } });
  if (effect.daily) and.push({ lastDailyDay: effect.daily.previousDay });
  return { userId, ops: { $ne: opId }, ...(and.length ? { $and: and } : {}) };
}

function changesOf(opId, effect, now) {
  const set = {
    diamonds: { $add: ['$diamonds', effect.diamonds] },
    scanCredits: { $add: ['$scanCredits', effect.scans] },
    ops: { $slice: [{ $concatArrays: ['$ops', [{ $literal: opId }]] }, -OPS_KEPT] },
    updatedAt: now,
  };
  if (effect.vipDays) {
    // Prolonge un VIP en cours, repart de maintenant s'il est fini.
    set.vipUntil = { $dateAdd: { startDate: { $max: ['$vipUntil', now] }, unit: 'day', amount: effect.vipDays } };
  }
  if (effect.binders.length) set.binders = { $concatArrays: ['$binders', { $literal: effect.binders }] };
  if (effect.offerId) {
    set[`purchased.${effect.offerId}`] = { $add: [{ $ifNull: [`$purchased.${effect.offerId}`, 0] }, 1] };
  }
  if (effect.daily) {
    set.lastDailyDay = { $literal: effect.daily.day };
    set.streak = effect.daily.streak;
    set.lastDailyAmount = effect.diamonds;
  }
  return [{ $set: set }];
}

/** Pourquoi l'écriture n'a rien touché : c'est ce qu'on dit au joueur. */
function refusalFor(wallet, effect) {
  if (effect.diamonds < 0 && wallet.diamonds < -effect.diamonds) {
    const short = -effect.diamonds - wallet.diamonds;
    return refusal(409, `Il vous manque ${short} diamant${short > 1 ? 's' : ''}`, 'diamants-insuffisants');
  }
  if (effect.offerId && effect.maxPerPlayer && (wallet.purchased?.[effect.offerId] ?? 0) >= effect.maxPerPlayer) {
    return refusal(409, 'Vous avez déjà pris cette offre autant de fois que permis', 'limite-offre');
  }
  if (effect.binders.length && wallet.binders.length + effect.binders.length > MAX_BINDERS) {
    return refusal(409, `Un compte tient ${MAX_BINDERS} classeurs achetés au plus`, 'limite-classeurs');
  }
  return refusal(409, 'L\'opération n\'a pas pu se faire. Réessayez.', 'conflit');
}

/** Ce que l'opération ajoute aux chiffres du jour. Indicatif : `walletOps` fait foi. */
function countersOf(op) {
  const { type, effect } = op;
  const inc = {};
  const add = (key, n) => { if (n) inc[key] = n; };
  add(effect.diamonds > 0 ? 'diamondsGranted' : 'diamondsSpent', Math.abs(effect.diamonds));
  add('vipDays', effect.vipDays);
  add('scansGranted', effect.scans);
  add('binders', effect.binders.length);
  if (type === 'daily') inc.connections = 1;
  if (type === 'purchase' || type === 'binder') inc.purchases = 1;
  if (effect.offerId) inc[`offers.${effect.offerId}`] = 1;
  return inc;
}

export async function countDay(inc, day = dayOf()) {
  if (Object.keys(inc).length) await col.economyDays().updateOne({ _id: day }, { $inc: inc }, { upsert: true });
}

async function settle(op) {
  const { modifiedCount } = await col.walletOps().updateOne(
    { _id: op._id, status: { $ne: 'done' } },
    { $set: { status: 'done', settledAt: new Date() }, $unset: { reason: '' } },
  );
  if (modifiedCount) await countDay(countersOf(op), dayOf(op.at));
}

/**
 * Applique une opération, une seule fois par `opId`.
 *
 * @param {object} input
 * @param {ObjectId} input.userId
 * @param {string} input.opId
 * @param {'daily'|'welcome'|'purchase'|'binder'|'grant'} input.type
 * @param {string} input.key      ce que l'opération fait : le même `opId` pour autre chose est refusé
 * @param {string} input.label    la ligne lue par le joueur et l'équipe
 * @param {object} input.effect   { diamonds, vipDays, scans, binders, offerId, maxPerPlayer, daily }
 * @param {object} [input.actor]  signature de l'équipe, pour un don
 */
export async function runOperation({ userId, opId, type, key, label, effect, actor = null }) {
  const full = {
    diamonds: 0, vipDays: 0, scans: 0, binders: [], offerId: null, maxPerPlayer: null, daily: null, ...effect,
  };
  await ensureWallet(userId);

  const op = { _id: new ObjectId(), userId, opId, type, key, label, effect: full, actor, status: 'pending', at: new Date() };
  try {
    await col.walletOps().insertOne(op);
  } catch (err) {
    if (err?.code !== 11000) throw err;
    return resumeOperation(userId, opId, key);
  }
  return apply(op);
}

/**
 * L'opération déjà enregistrée sous cet `opId`, menée à son terme ; `null` s'il
 * n'y en a pas. À appeler **avant** de contrôler un prix ou un droit : ils ont
 * pu changer depuis, et un achat réussi ne doit pas être annoncé refusé.
 */
export async function resumeOperation(userId, opId, key) {
  const op = await col.walletOps().findOne({ userId, opId });
  if (!op) return null;
  if (op.key !== key) throw refusal(409, 'Cet identifiant a déjà servi à une autre opération', 'operation-differente');
  if (op.status === 'done') return { op, replayed: true };
  if (op.status === 'refused') throw refusal(409, op.reason, 'deja-refusee');
  return apply(op);
}

async function apply(op) {
  const { userId, opId } = op;
  // L'effet appliqué est celui qui a été figé, même si les réglages ont changé entre deux essais.
  const now = new Date();
  const { matchedCount } = await col.wallets().updateOne(
    guardFilter(userId, opId, op.effect),
    changesOf(opId, op.effect, now),
  );
  if (!matchedCount) {
    const wallet = await walletOf(userId);
    if (!wallet.ops.includes(opId)) {
      const why = refusalFor(wallet, op.effect);
      await col.walletOps().updateOne({ _id: op._id, status: 'pending' }, { $set: { status: 'refused', reason: why.message, settledAt: now } });
      throw why;
    }
  }
  await settle(op);
  return { op, replayed: false };
}

/**
 * Tranche les opérations restées `pending` après un arrêt : appliquées si le
 * portefeuille porte leur `opId`, abandonnées sinon. Jamais rejouées d'office :
 * un joueur ne doit pas découvrir un débit des heures après son geste.
 */
export async function settlePending({ olderThanMs = PENDING_GRACE_MS } = {}) {
  const limit = new Date(Date.now() - olderThanMs);
  const pending = await col.walletOps().find({ status: 'pending', at: { $lte: limit } }).sort({ at: 1 }).limit(1000).toArray();
  const result = { done: 0, abandoned: 0 };
  for (const op of pending) {
    const applied = await col.wallets().findOne({ userId: op.userId, ops: op.opId }, { projection: { _id: 1 } });
    if (applied) {
      await settle(op);
      result.done += 1;
    } else {
      await col.walletOps().updateOne({ _id: op._id, status: 'pending' }, { $set: { status: 'abandoned', settledAt: new Date() } });
      result.abandoned += 1;
    }
  }
  return result;
}
