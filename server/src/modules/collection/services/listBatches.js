import { col } from '../../../core/database/collections.js';
import { pageMeta, pagination } from '../../../core/http/pagination.js';

export async function listBatches({ user, query }) {
  const page = pagination(query, { defaultLimit: 20 });
  const [data, total] = await Promise.all([
    col.batches().find({ userId: user._id }).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.batches().countDocuments({ userId: user._id }),
  ]);
  return { data, meta: pageMeta(page, total) };
}
