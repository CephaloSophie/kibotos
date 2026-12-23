import { col } from '../../../../core/database/collections.js';
import { auditScope } from '../domain/auditScope.js';

export async function catalogOverview({ user }) {
  const me = user._id;
  const [seriesByStatus, categoriesByStatus, pendingForMe, sentPending, recent, cards, collectors] = await Promise.all([
    col.series().aggregate([{ $match: { ownerId: null } }, { $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
    col.categories().aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
    col.reviews().find({ status: 'pending', 'assignedTo._id': me }, { projection: { history: 0 } })
      .sort({ submittedAt: 1 }).limit(10).toArray(),
    col.reviews().countDocuments({ status: 'pending', 'submittedBy._id': me }),
    col.auditLogs().find(auditScope(user)).sort({ at: -1 }).limit(15).toArray(),
    col.cards().estimatedDocumentCount(),
    col.users().estimatedDocumentCount(),
  ]);
  const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id ?? 'inconnu', r.n]));
  return {
    series: toMap(seriesByStatus),
    categories: toMap(categoriesByStatus),
    cards,
    accounts: collectors,
    pendingForMe,
    sentPending,
    recent,
  };
}
