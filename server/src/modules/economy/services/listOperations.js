import { col } from '../../../core/database/collections.js';
import { pageMeta, pagination } from '../../../core/http/pagination.js';

/** Ce qui est entré et sorti du portefeuille. */
export async function listOperations({ user, query }) {
  const page = pagination(query, { defaultLimit: 20, maxLimit: 50 });
  const filter = { userId: user._id, status: 'done' };
  const [rows, total] = await Promise.all([
    col.walletOps().find(filter, { projection: { type: 1, label: 1, at: 1, effect: 1 } })
      .sort({ at: -1, _id: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.walletOps().countDocuments(filter, { limit: 10_000 }),
  ]);
  return {
    data: rows.map((o) => ({
      _id: o._id, type: o.type, label: o.label, at: o.at,
      diamonds: o.effect.diamonds, vipDays: o.effect.vipDays, scans: o.effect.scans, binders: o.effect.binders.length,
    })),
    meta: pageMeta(page, total),
  };
}
