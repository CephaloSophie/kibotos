import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { refreshUserSeriesStatsMany } from '../../series/services/userStats.js';
import { settleGap } from './settleGap.js';

const emptyResult = (lines) => ({
  lines, pointees: 0, conformes: 0, manquants: 0, surplus: 0, cartesManquantes: 0, cartesSurplus: 0, ajustees: 0, unresolved: 0,
});

/** Range une ligne comptée dans le bilan ; renvoie l'écart avec ce que l'application croyait. */
function tally(result, line) {
  const gap = line.counted - line.expected;
  result.pointees += 1;
  if (gap === 0) result.conformes += 1;
  if (gap < 0) { result.manquants += 1; result.cartesManquantes -= gap; }
  if (gap > 0) { result.surplus += 1; result.cartesSurplus += gap; }
  return gap;
}

/**
 * Clôture le pointage.
 *
 * `apply: true` aligne la collection sur ce qui a été compté : les manques
 * sortent comme **pertes** (traçables et annulables), les surplus rentrent
 * comme exemplaires retrouvés. Sinon les écarts restent ouverts et
 * ressortent dans les anomalies, à trancher plus tard.
 */
export async function closeSession({ user, params, body }) {
  const userId = user._id;
  const _id = oid(params.id, 'pointage');
  const session = await col.inventories().findOne({ _id, userId });
  if (!session) throw new HttpError(404, 'Pointage introuvable');
  if (session.status !== 'open') throw new HttpError(400, 'Ce pointage est déjà clôturé');

  const apply = body?.apply === true;
  const result = emptyResult(session.lines.length);
  const touched = new Set();
  const lines = [];
  for (const line of session.lines) {
    if (line.counted === null || line.counted === undefined) { lines.push(line); continue; }
    const gap = tally(result, line);
    const seriesId = gap !== 0 && apply ? await settleGap(user, line, gap, _id) : null;
    if (seriesId) { touched.add(String(seriesId)); result.ajustees += 1; }
    const resolved = gap === 0 || Boolean(seriesId);
    if (!resolved) result.unresolved += 1;
    lines.push({ ...line, resolved });
  }
  if (touched.size) await refreshUserSeriesStatsMany(userId, [...touched]);

  await col.inventories().updateOne({ _id, userId }, {
    $set: {
      status: 'closed',
      closedAt: new Date(),
      applied: apply,
      lines,
      result,
      note: typeof body?.note === 'string' ? body.note.slice(0, 600) : null,
    },
  });
  return { ...result, applied: apply };
}
