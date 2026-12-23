import { col } from '../../../core/database/collections.js';
import { refreshUserSeriesStats } from '../../series/services/userStats.js';
import { loadCard } from './copies.js';

export async function removeOwnedCard({ user, params }) {
  const card = await loadCard(params.cardId, user);
  const { deletedCount } = await col.items().deleteOne({ userId: user._id, cardId: card._id });
  await refreshUserSeriesStats(user._id, card.seriesId);
  return { removed: deletedCount > 0 };
}
