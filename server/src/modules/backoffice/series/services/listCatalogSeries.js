import { col } from '../../../../core/database/collections.js';
import { oid } from '../../../../core/database/objectId.js';
import { pageMeta, pagination } from '../../../../core/http/pagination.js';
import { escapeRegex } from '../../../../core/text.js';
import { attachCategories } from '../../../categories/services/categoriesCache.js';
import { STATUS_LABELS } from '../../../review/domain/statusLabels.js';
import { rightsOn } from '../domain/seriesRights.js';

export async function listCatalogSeries({ user, query }) {
  const page = pagination(query, { defaultLimit: 20, maxLimit: 100 });
  const base = { ownerId: null };
  if (query.category) base.categoryId = oid(query.category, 'catégorie');
  if (query.q) {
    const rx = new RegExp(escapeRegex(String(query.q)), 'i');
    base.$or = [{ name: rx }, { setNumber: rx }, { code: rx }];
  }
  if (query.mine === '1') base['createdBy._id'] = user._id;
  if (query.assigned === '1') base['review.assignedTo._id'] = user._id;

  const filter = { ...base };
  if (STATUSES.includes(query.status)) filter.status = query.status;

  const sorts = {
    updated: { updatedAt: -1, _id: -1 },
    name: { name: 1, _id: 1 },
    created: { createdAt: -1, _id: -1 },
    cards: { totalCards: -1, _id: 1 },
  };

  const [rows, total, byStatus] = await Promise.all([
    col.series().find(filter, {
      projection: {
        name: 1, setNumber: 1, code: 1, language: 1, categoryId: 1, status: 1, totalCards: 1,
        catalogValueEur: 1, createdBy: 1, updatedBy: 1, createdAt: 1, updatedAt: 1, publishedAt: 1,
        publishedBy: 1, review: 1, rejection: 1, releaseDate: 1,
      },
    }).sort(sorts[query.sort] ?? sorts.updated).skip(page.skip).limit(page.limit).toArray(),
    col.series().countDocuments(filter),
    col.series().aggregate([{ $match: base }, { $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
  ]);

  const data = (await attachCategories(rows)).map((s) => ({ ...s, rights: rightsOn(user, s) }));
  return {
    data,
    meta: pageMeta(page, total),
    counts: Object.fromEntries(STATUSES.map((st) => [st, byStatus.find((b) => b._id === st)?.n ?? 0])),
  };
}

const STATUSES = Object.keys(STATUS_LABELS);
