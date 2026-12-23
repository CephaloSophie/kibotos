import { findItem, loadCard } from './copies.js';

export async function getOwnedCard({ user, params }) {
  const card = await loadCard(params.cardId, user);
  const item = await findItem(user._id, card._id);
  return {
    ...card,
    quantity: item?.quantity ?? 0,
    owned: (item?.quantity ?? 0) > 0,
    tags: item?.tags ?? [],
    favoriteIds: item?.favoriteIds ?? [],
    copies: item?.copies ?? [],
    note: item?.note ?? null,
    firstAcquiredAt: item?.firstAcquiredAt ?? null,
    lastAcquiredAt: item?.lastAcquiredAt ?? null,
  };
}
