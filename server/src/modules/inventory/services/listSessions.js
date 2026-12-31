import { col } from '../../../core/database/collections.js';
import { pageMeta, pagination } from '../../../core/http/pagination.js';

export async function listSessions({ user, query }) {
  const page = pagination(query, { defaultLimit: 20, maxLimit: 100 });
  const filter = { userId: user._id };
  if (query.status) filter.status = String(query.status);

  const [rows, total] = await Promise.all([
    col.inventories().find(filter, { projection: { lines: 0 } })
      .sort({ startedAt: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.inventories().countDocuments(filter),
  ]);

  return { data: rows, meta: pageMeta(page, total) };
}
