import { col } from '../../../../core/database/collections.js';
import { pageMeta, pagination } from '../../../../core/http/pagination.js';
import { escapeRegex, normalize } from '../../../../core/text.js';
import { rightsOn } from '../domain/seriesRights.js';
import { loadSeries } from './loadCatalogSeries.js';

export async function listCatalogCards({ user, query, params }) {
  const series = await loadSeries(params.id);
  const page = pagination(query, { defaultLimit: 25, maxLimit: 200 });
  const filter = { seriesId: series._id };
  if (query.q) {
    const raw = String(query.q).trim();
    filter.$or = [
      { searchName: new RegExp(escapeRegex(normalize(raw)), 'i') },
      { number: new RegExp(escapeRegex(raw), 'i') },
      { illustrator: new RegExp(escapeRegex(raw), 'i') },
    ];
    if (/^\d+$/.test(raw)) filter.$or.push({ index: Number(raw) });
  }
  if (query.rarity) filter.rarity = String(query.rarity);
  if (query.missing === 'image') filter.$and = [{ $or: [{ image: null }, { image: { $exists: false } }] }];
  if (query.missing === 'price') filter.basePriceEur = null;

  const sorts = {
    index: { index: 1 },
    name: { searchName: 1, index: 1 },
    price: { priceEur: -1, index: 1 },
    updated: { updatedAt: -1, index: 1 },
  };

  const [cards, total] = await Promise.all([
    col.cards().find(filter).sort(sorts[query.sort] ?? sorts.index).skip(page.skip).limit(page.limit).toArray(),
    col.cards().countDocuments(filter),
  ]);

  // Combien de collectionneurs possèdent chaque carte : à savoir avant d'y toucher.
  const owners = cards.length
    ? await col.items().aggregate([
      { $match: { cardId: { $in: cards.map((c) => c._id) } } },
      { $group: { _id: '$cardId', n: { $sum: 1 } } },
    ]).toArray()
    : [];
  const ownersBy = new Map(owners.map((o) => [String(o._id), o.n]));

  return {
    data: cards.map((c) => ({ ...c, collectors: ownersBy.get(String(c._id)) ?? 0 })),
    meta: pageMeta(page, total),
    rights: rightsOn(user, series),
  };
}
