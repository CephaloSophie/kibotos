import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { actorOf } from '../../audit/services/audit.js';
import { parseBooster } from '../domain/booster.js';
import { refreshSeriesCatalog } from './catalogStats.js';
import { readGoals } from './seriesGoals.js';

/**
 * Ce qui appartient à la série elle-même : son nom officiel, son booster et ses
 * objectifs. Le propriétaire d'une série privée les change ; au catalogue, c'est
 * le back-office.
 *
 * Tout est contrôlé avant d'écrire.
 *
 * @returns {Promise<object>} les champs changés
 */
export async function editOwnSeries(series, user, body) {
  const isOwner = String(series.ownerId ?? '') === String(user._id);
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
  if (name && !isOwner) {
    throw new HttpError(400, 'Le nom officiel d\'une série du catalogue n\'est pas modifiable — utilisez le surnom');
  }
  if (body.booster !== undefined && !isOwner) {
    throw new HttpError(400, 'Le booster d\'une série du catalogue se règle dans l\'administration');
  }
  if (body.goals !== undefined && !isOwner) {
    throw new HttpError(400, 'Les objectifs d\'une série du catalogue se règlent dans l\'administration');
  }

  const changes = {
    ...(name ? { name } : {}),
    ...(body.booster !== undefined ? { booster: parseBooster(body.booster) } : {}),
    ...(body.goals !== undefined ? { goals: await readGoals(body.goals, series._id) } : {}),
  };
  if (!Object.keys(changes).length) return changes;

  await col.series().updateOne({ _id: series._id }, { $set: { ...changes, updatedAt: new Date(), updatedBy: actorOf(user) } });
  if (name) {
    // Le nom est recopié sur chaque carte et dans la collection de son propriétaire.
    await col.cards().updateMany({ seriesId: series._id }, { $set: { seriesName: name } });
    await col.items().updateMany({ userId: user._id, seriesId: series._id }, { $set: { 'card.seriesName': name } });
  }
  if (!changes.goals) return changes;
  await refreshSeriesCatalog(series._id);
  const { goalCounts } = await col.series().findOne({ _id: series._id }, { projection: { goalCounts: 1 } });
  return { ...changes, goalCounts };
}
