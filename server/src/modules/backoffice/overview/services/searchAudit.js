import { col } from '../../../../core/database/collections.js';
import { oid } from '../../../../core/database/objectId.js';
import { pageMeta, pagination } from '../../../../core/http/pagination.js';
import { escapeRegex } from '../../../../core/text.js';
import { can } from '../../../auth/domain/roles.js';
import { auditScope } from '../domain/auditScope.js';

/** Journal : qui a fait quoi, sur quoi, quand — filtrable. */
export async function searchAudit({ user, query }) {
  const page = pagination(query, { defaultLimit: 30, maxLimit: 200 });
  const filter = { ...auditScope(user) };
  if (query.actor && can(user, 'audit.readAll')) filter['actor._id'] = oid(query.actor, 'compte');
  if (query.action) filter.action = new RegExp(`^${escapeRegex(String(query.action))}`);
  if (['series', 'card', 'category', 'user'].includes(query.type)) filter['target.type'] = query.type;
  if (query.seriesId) filter['target.seriesId'] = oid(query.seriesId, 'série');
  if (query.q) filter['target.label'] = new RegExp(escapeRegex(String(query.q)), 'i');
  // Une recherche dans le texte lit chaque ligne : sans période donnée, les 90 derniers jours.
  const from = query.from ? new Date(query.from) : query.q ? new Date(Date.now() - 90 * 86_400_000) : null;
  const to = query.to ? new Date(query.to) : null;
  if ((from && !Number.isNaN(from.getTime())) || (to && !Number.isNaN(to.getTime()))) {
    filter.at = {};
    if (from && !Number.isNaN(from.getTime())) filter.at.$gte = from;
    if (to && !Number.isNaN(to.getTime())) filter.at.$lte = to;
  }

  const [data, total] = await Promise.all([
    col.auditLogs().find(filter).sort({ at: -1, _id: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.auditLogs().countDocuments(filter, { limit: 10_000 }),
  ]);
  return { data, meta: pageMeta(page, total) };
}
