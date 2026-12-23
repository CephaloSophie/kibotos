import { col } from '../../../../core/database/collections.js';
import { oid } from '../../../../core/database/objectId.js';
import { HttpError } from '../../../../core/http/HttpError.js';
import { actorOf, auditMany } from '../../../audit/services/audit.js';
import { can } from '../../../auth/domain/roles.js';
import { marketPrice } from '../../../cards/domain/pricing.js';
import { syncItemSnapshots } from '../../../cards/services/syncItemSnapshots.js';
import { assertCanEditSeries } from '../../../review/domain/editRights.js';
import { markSeriesStale } from '../../../series/services/statsQueue.js';
import { parsePrice } from '../domain/readPrice.js';
import { loadSeries } from './loadCatalogSeries.js';

/**
 * Prix de plusieurs cartes d'un coup : `[{ cardId, basePriceEur }]`. Le prix
 * saisi est le prix source ; la valeur retenue (+60 %) en découle.
 */
export async function updatePrices({ user, params, body }) {
  const series = await loadSeries(params.id);
  if (series.status === 'published') {
    if (!can(user, 'card.price')) throw new HttpError(403, 'Les prix d\'une série publiée sont fixés par un super administrateur');
  } else {
    assertCanEditSeries(user, series);
  }
  const list = Array.isArray(body?.prices) ? body.prices.slice(0, 2000) : [];
  if (!list.length) throw new HttpError(400, 'Aucun prix à enregistrer');

  const ids = list.map((p) => oid(p.cardId, 'carte'));
  const cards = await col.cards().find({ _id: { $in: ids }, seriesId: series._id }).toArray();
  const byId = new Map(cards.map((c) => [String(c._id), c]));
  const now = new Date();
  const signature = actorOf(user);

  const ops = [];
  const changed = [];
  for (const p of list) {
    const card = byId.get(String(p.cardId));
    if (!card) continue;
    const basePriceEur = parsePrice(p.basePriceEur);
    if (basePriceEur === (card.basePriceEur ?? null)) continue;
    ops.push({
      updateOne: {
        filter: { _id: card._id },
        update: { $set: { basePriceEur, priceEur: marketPrice(basePriceEur), updatedAt: now, updatedBy: signature } },
      },
    });
    changed.push({ card, from: card.basePriceEur ?? null, to: basePriceEur });
  }
  if (!ops.length) return { updated: 0 };

  await col.cards().bulkWrite(ops, { ordered: false });
  await col.series().updateOne({ _id: series._id }, { $set: { updatedAt: now, updatedBy: signature, pricesUpdatedAt: now } });
  await syncItemSnapshots(series._id, changed.map((c) => c.card._id));
  await markSeriesStale(series._id);

  await auditMany(user, 'card.price', changed.map((c) => ({
    target: { type: 'card', id: c.card._id, label: `${c.card.number} ${c.card.name}`, seriesId: series._id },
    changes: [{ field: 'basePriceEur', from: c.from, to: c.to }],
  })));
  return { updated: changed.length };
}
