import { col } from '../../../../core/database/collections.js';
import { STATUS_LABELS } from '../../../review/domain/statusLabels.js';
import { rightsOn } from '../domain/categoryRights.js';

export async function listAllCategories({ user, query }) {
  const filter = {};
  if (STATUS_LABELS[query.status]) filter.status = query.status;
  const [categories, counts] = await Promise.all([
    col.categories().find(filter).sort({ order: 1, name: 1 }).limit(500).toArray(),
    col.series().aggregate([
      { $match: { ownerId: null } },
      { $group: { _id: { c: '$categoryId', s: '$status' }, n: { $sum: 1 } } },
    ]).toArray(),
  ]);
  const followersBy = await followersByCategory(categories.map((c) => c._id));

  return {
    data: categories.map((c) => {
      const mine = counts.filter((x) => String(x._id.c) === String(c._id));
      return {
        ...c,
        statusLabel: STATUS_LABELS[c.status] ?? c.status,
        series: Object.fromEntries(mine.map((x) => [x._id.s, x.n])),
        seriesTotal: mine.reduce((n, x) => n + x.n, 0),
        followers: followersBy.get(String(c._id)) ?? 0,
        rights: rightsOn(user, c),
      };
    }),
  };
}

/** Suiveurs par catégorie : comptés sur leur index, gardés une minute. */
const FOLLOWERS_MS = 60_000;
let followers = { at: 0, key: '', by: new Map() };

async function followersByCategory(ids) {
  const key = ids.join();
  if (followers.key === key && Date.now() - followers.at < FOLLOWERS_MS) return followers.by;
  const counts = await Promise.all(ids.map((id) => col.users().countDocuments({ categoryIds: id })));
  followers = { at: Date.now(), key, by: new Map(ids.map((id, i) => [String(id), counts[i]])) };
  return followers.by;
}
