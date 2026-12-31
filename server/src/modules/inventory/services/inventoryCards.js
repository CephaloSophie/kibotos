import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { pageMeta, pagination } from '../../../core/http/pagination.js';
import { round2 } from '../../../core/numbers.js';
import { escapeRegex } from '../../../core/text.js';
import { inventoryPipeline, parseScope } from '../domain/inventoryPipeline.js';

function inventoryMatch({ user, scope, query }) {
  const match = { userId: user._id };
  if (query.seriesId) match.seriesId = oid(query.seriesId, 'série');
  else if (scope.categoryId) match.categoryId = scope.categoryId;
  if (query.favorite) match.favoriteIds = oid(query.favorite, 'favori');
  if (query.tag) match.tags = String(query.tag);
  if (query.q) {
    const rx = new RegExp(escapeRegex(String(query.q)), 'i');
    match.$or = [{ 'card.searchName': rx }, { 'card.number': rx }, { 'card.name': rx }];
  }
  return match;
}

const inventoryCard = (item) => ({
  ...item.card,
  _id: item.cardId,
  itemId: item._id,
  seriesId: item.seriesId,
  seriesName: item.serie?.name ?? item.card?.seriesName ?? null,
  quantity: item.quantity,
  binderQty: item.binderQty,
  extraQty: item.extraQty,
  runs: item.runs,
  owned: true,
  tags: item.tags ?? [],
  favoriteIds: item.favoriteIds ?? [],
  copies: item.copies ?? [],
  firstAcquiredAt: item.firstAcquiredAt,
  lastAcquiredAt: item.lastAcquiredAt,
});

/**
 * Les cartes de l'inventaire, selon la portée demandée.
 *
 * `scope=binder` ne retient que ce qui garnit un classeur, `scope=extras` que
 * les exemplaires en trop. `binderQty` et `extraQty` sont renvoyés pour chaque
 * carte : c'est ce qu'il faut compter dans la main, et ce qu'il faut compter
 * dans la boîte à doubles.
 */
export async function inventoryCards(request) {
  const { user, query } = request;
  const page = pagination(query);
  const scope = parseScope(query.scope);
  const pipeline = inventoryPipeline(inventoryMatch(request), { userId: user._id, scope, sort: query.sort, page });
  const [{ data, total: [counted], sums: [sums = {}] }] = await col.items().aggregate(pipeline, { allowDiskUse: true }).toArray();
  const total = counted?.n ?? 0;

  return {
    data: data.map(inventoryCard),
    meta: { ...pageMeta(page, total), scope },
    totals: {
      cards: total,
      copies: sums.copies ?? 0,
      binder: sums.binder ?? 0,
      extras: sums.extras ?? 0,
      valueEur: round2(sums.value),
      scopeValueEur: round2(sums.scopeValue),
    },
  };
}
