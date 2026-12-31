import { col } from '../../../core/database/collections.js';
import { pageMeta, pagination } from '../../../core/http/pagination.js';
import { collectionSort } from '../domain/collectionQuery.js';
import { countFor, resolveMatch } from './collectionSelection.js';

export async function listOwnedCards(request) {
  const page = pagination(request.query);
  const match = await resolveMatch(request);
  const { sort, key, dir } = collectionSort(request.query);

  const [rows, total] = await Promise.all([
    col.items()
      .find(match)
      .sort(sort)
      .skip(page.skip)
      .limit(page.limit)
      .toArray(),
    countFor(request.user._id, match),
  ]);

  const data = rows.map((item) => ({
    ...item.card,
    _id: item.cardId,
    itemId: item._id,
    seriesId: item.seriesId,
    quantity: item.quantity,
    owned: true,
    tags: item.tags ?? [],
    favoriteIds: item.favoriteIds ?? [],
    copies: item.copies ?? [],
    note: item.note ?? null,
    firstAcquiredAt: item.firstAcquiredAt,
    lastAcquiredAt: item.lastAcquiredAt,
  }));

  return { data, meta: { ...pageMeta(page, total), sort: key, dir } };
}
