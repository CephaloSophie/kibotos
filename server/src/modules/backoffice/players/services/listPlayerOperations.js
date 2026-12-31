import { col } from '../../../../core/database/collections.js';
import { oid } from '../../../../core/database/objectId.js';
import { pageMeta, pagination } from '../../../../core/http/pagination.js';
import { COUNT_MAX } from '../domain/limits.js';

export async function listPlayerOperations({ query, params }) {
  const page = pagination(query, { defaultLimit: 20, maxLimit: 100 });
  const filter = { userId: oid(params.id, 'compte') };
  const [data, total] = await Promise.all([
    col.walletOps().find(filter, { projection: { key: 0 } }).sort({ at: -1, _id: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.walletOps().countDocuments(filter, { limit: COUNT_MAX }),
  ]);
  return { data, meta: pageMeta(page, total) };
}
