import { HttpError } from '../../../core/http/HttpError.js';
import { refreshUserSeriesStats } from '../../series/services/userStats.js';
import { addCopies, findItem, loadCard, persist } from './copies.js';

/** Incrémente (ou décrémente) le nombre d'exemplaires. */
export async function incrementOwnedCard({ user, params, body }) {
  const userId = user._id;
  const card = await loadCard(params.cardId, user);
  const delta = Math.max(-999, Math.min(999, Number(body?.delta ?? 1) || 1));
  const item = await findItem(userId, card._id);

  if (delta > 0) {
    await addCopies(userId, card, delta, { acquiredAt: body?.acquiredAt, note: body?.note ?? null });
  } else if (item) {
    const copies = (item.copies ?? []).slice().sort((a, b) => a.acquiredAt - b.acquiredAt);
    const result = await persist({ ...item, copies: copies.slice(0, Math.max(0, copies.length + delta)) });
    if (!result) {
      await refreshUserSeriesStats(userId, card.seriesId);
      return { removed: true, cardId: card._id, quantity: 0 };
    }
  } else {
    throw new HttpError(400, 'Carte absente de la collection');
  }

  await refreshUserSeriesStats(userId, card.seriesId);
  const fresh = await findItem(userId, card._id);
  return fresh ?? { removed: true, cardId: card._id, quantity: 0 };
}
