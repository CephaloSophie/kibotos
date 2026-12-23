import { col } from '../../../core/database/collections.js';
import { dayOf, shiftDay } from '../domain/days.js';
import { current } from './publication.js';
import { countDay, ensureWallet, isVip, parseOpId, refusal, walletOf } from './wallet.js';

/**
 * Cartes scannées par jour. La limite du jour d'abord, puis les scans achetés.
 *
 * La lecture se fait sur le téléphone : un scan est **déclaré**, pas prouvé.
 * C'est une limite commerciale, pas une sécurité. La saisie au clavier reste
 * libre et ne compte jamais.
 */
const IDS_KEPT = 500;
const KEEP_DAYS = 90;

const limitFor = (wallet) => {
  const accounts = current()?.accounts;
  if (!accounts) return null;
  return isVip(wallet) ? accounts.vipScansPerDay : accounts.freeScansPerDay;
};

/** `limit` et `remaining` à `null` : sans limite. */
export async function scanState(userId, wallet) {
  const limit = limitFor(wallet);
  const day = await col.scanDays().findOne({ userId, day: dayOf() }, { projection: { count: 1 } });
  const used = day?.count ?? 0;
  return {
    limit, used, credits: wallet.scanCredits,
    remaining: limit === null ? null : Math.max(0, limit - used) + wallet.scanCredits,
  };
}

async function useDailyScan(userId, day, scanId, limit, retry = true) {
  const filter = { userId, day, ids: { $ne: scanId }, ...(limit === null ? {} : { count: { $lt: limit } }) };
  try {
    await col.scanDays().updateOne(filter, {
      $inc: { count: 1 },
      $push: { ids: { $each: [scanId], $slice: -IDS_KEPT } },
      $setOnInsert: { expiresAt: new Date(`${shiftDay(day, KEEP_DAYS)}T00:00:00Z`) },
    }, { upsert: true });
    return 'counted';
  } catch (err) {
    // Le jour existe mais le filtre l'écarte : limite atteinte, ou scan déjà compté.
    if (err?.code !== 11000) throw err;
    const today = await col.scanDays().findOne({ userId, day }, { projection: { count: 1, ids: 1 } });
    if (today?.ids.includes(scanId)) return 'known';
    // Deux premiers scans du jour au même instant : l'autre a créé le compteur, il reste de la place.
    if (retry && (limit === null || today?.count < limit)) return useDailyScan(userId, day, scanId, limit, false);
    return 'full';
  }
}

async function useCredit(userId, scanId) {
  await ensureWallet(userId);
  const { matchedCount } = await col.wallets().updateOne(
    { userId, scanCredits: { $gte: 1 }, scanOps: { $ne: scanId } },
    {
      $inc: { scanCredits: -1 },
      $push: { scanOps: { $each: [scanId], $slice: -IDS_KEPT } },
      $set: { updatedAt: new Date() },
    },
  );
  if (matchedCount) return 'counted';
  return await col.wallets().findOne({ userId, scanOps: scanId }, { projection: { _id: 1 } }) ? 'known' : 'full';
}

export async function recordScan(userId, rawScanId) {
  const scanId = parseOpId(rawScanId);
  const wallet = await walletOf(userId);
  const limit = limitFor(wallet);
  const day = dayOf();

  // À zéro par jour, l'upsert créerait le compteur et accorderait un premier scan.
  let outcome = limit === 0 ? 'full' : await useDailyScan(userId, day, scanId, limit);
  if (outcome === 'full') outcome = await useCredit(userId, scanId);
  if (outcome === 'full') {
    throw refusal(409, 'Vous avez utilisé vos scans du jour. La saisie au clavier reste libre.', 'limite-scans');
  }
  if (outcome === 'counted') await countDay({ scans: 1 }, day);
  return scanState(userId, await walletOf(userId));
}
