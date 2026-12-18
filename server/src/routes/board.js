import express from 'express';
import { col } from '../db.js';
import { HttpError, asyncRoute, oid } from '../lib.js';
import { cached, userKey } from '../cache.js';
import { loadVisibleSeries, userStateOf } from '../access.js';

const router = express.Router();

/**
 * Tableau de bord, global ou ramené à un périmètre.
 *
 * Un seul calcul sert les trois écrans — toute la collection, une série, une
 * liste de favoris — pour que les mêmes mesures soient dites de la même façon
 * partout. Le périmètre vient de `seriesId`, `favorite` ou `tag` ; sans
 * paramètre, c'est la collection entière.
 *
 * Deux mesures de doublons cohabitent, volontairement distinctes :
 *
 * - `duplicatedCards` / `duplicatedCopies` — le vocabulaire des compteurs :
 *   une carte détenue 3 fois, ce sont 3 exemplaires en double ;
 * - `extraCopies` — les exemplaires **au-delà du premier** : la même carte
 *   détenue 3 fois en donne 2. C'est ce qu'on a en trop, donc ce qu'on peut
 *   échanger.
 */

const round = (v) => Math.round((v ?? 0) * 100) / 100;

const CARD_FIELDS = {
  name: 1, number: 1, index: 1, rarity: 1, image: 1, remoteImage: 1,
  priceEur: 1, basePriceEur: 1, illustrator: 1,
};

/** Carte prête à l'affichage, depuis une ligne de collection. */
const fromItem = (item) => (item ? {
  _id: item.cardId,
  itemId: item._id,
  seriesId: item.seriesId,
  setNumber: item.setNumber,
  quantity: item.quantity,
  owned: true,
  firstAcquiredAt: item.firstAcquiredAt ?? null,
  lastAcquiredAt: item.lastAcquiredAt ?? null,
  tags: item.tags ?? [],
  ...item.card,
} : null);

router.get('/', asyncRoute(async (req, res) => {
  const { userId, categoryId } = req.scope;
  const key = userKey(userId, 'board', req.query.seriesId, req.query.favorite, req.query.tag, categoryId);
  const payload = await cached(key, () => buildBoard(req.query, req));
  res.json(payload);
}));

async function buildBoard(query, req) {
  const { userId, categoryId } = req.scope;

  /* ------------------------------------------------------------ périmètre */

  const match = { userId };
  const scope = { kind: 'global', name: 'Toute la collection', subtitle: null };

  if (query.seriesId) {
    const found = await loadVisibleSeries(query.seriesId, req.user, {
      projection: { name: 1, setNumber: 1, totalCards: 1, catalogValueEur: 1, ownerId: 1, status: 1 },
    });
    const state = await userStateOf(userId, found._id);
    const series = {
      ...found,
      alias: state?.alias ?? null,
      runs: state?.runs ?? 1,
      stats: state?.stats ?? { catalogValueEur: found.catalogValueEur ?? 0, levels: [] },
    };
    const seriesId = found._id;
    match.seriesId = seriesId;
    scope.kind = 'series';
    scope.id = seriesId;
    scope.name = series.name;
    scope.subtitle = series.alias ?? series.setNumber;
    scope.series = series;
  } else if (query.favorite) {
    const favoriteId = oid(query.favorite, 'favori');
    const favorite = await col.favorites().findOne({ _id: favoriteId, userId });
    if (!favorite) throw new HttpError(404, 'Liste de favoris introuvable');
    match.favoriteIds = favoriteId;
    scope.kind = 'favorite';
    scope.id = favoriteId;
    scope.name = favorite.name;
    scope.subtitle = 'Liste de favoris';
  } else if (query.tag) {
    match.tags = String(query.tag);
    scope.kind = 'tag';
    scope.name = String(query.tag);
    scope.subtitle = 'Étiquette';
  }
  // La catégorie active délimite la collection entière et les étiquettes ;
  // une série ou une liste de favoris se suffit à elle-même.
  if (categoryId && (scope.kind === 'global' || scope.kind === 'tag')) match.categoryId = categoryId;

  /* ---------------------------------------------- catalogue du périmètre */

  let catalog = 0;
  let catalogValueEur = 0;
  let catalogMatch = null;

  if (scope.kind === 'series') {
    catalog = scope.series.totalCards ?? 0;
    catalogValueEur = scope.series.stats?.catalogValueEur ?? 0;
    catalogMatch = { seriesId: scope.id };
  } else if (scope.kind === 'global') {
    // Le catalogue d'un collectionneur : les séries qu'il suit ou entame.
    const stateMatch = { userId };
    if (categoryId) stateMatch.categoryId = categoryId;
    const states = await col.userSeries().find(stateMatch, {
      projection: { seriesId: 1, totalCards: 1, 'stats.catalogValueEur': 1 },
    }).toArray();
    catalog = states.reduce((n, s) => n + (s.totalCards ?? 0), 0);
    catalogValueEur = states.reduce((n, s) => n + (s.stats?.catalogValueEur ?? 0), 0);
    catalogMatch = { seriesId: { $in: states.map((s) => s.seriesId) } };
  }

  /* --------------------------------------------------------- un seul balayage */

  const [facets] = await col.items().aggregate([
    { $match: match },
    {
      $facet: {
        totals: [{
          $group: {
            _id: null,
            cards: { $sum: 1 },
            copies: { $sum: '$quantity' },
            singles: { $sum: { $cond: [{ $eq: ['$quantity', 1] }, 1, 0] } },
            duplicatedCards: { $sum: { $cond: [{ $gt: ['$quantity', 1] }, 1, 0] } },
            duplicatedCopies: { $sum: { $cond: [{ $gt: ['$quantity', 1] }, '$quantity', 0] } },
            extraCopies: { $sum: { $max: [{ $subtract: ['$quantity', 1] }, 0] } },
            maxCopies: { $max: '$quantity' },
            valueEur: { $sum: { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] } },
            unitValueEur: { $sum: { $ifNull: ['$card.priceEur', 0] } },
            extraValueEur: {
              $sum: {
                $multiply: [
                  { $ifNull: ['$card.priceEur', 0] },
                  { $max: [{ $subtract: ['$quantity', 1] }, 0] },
                ],
              },
            },
          },
        }],
        quantities: [
          { $group: { _id: '$quantity', cards: { $sum: 1 }, copies: { $sum: '$quantity' } } },
          { $sort: { _id: 1 } },
        ],
        rarities: [
          {
            $group: {
              _id: { $ifNull: ['$card.rarity', 'Sans rareté'] },
              cards: { $sum: 1 },
              copies: { $sum: '$quantity' },
              valueEur: { $sum: { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] } },
            },
          },
          { $sort: { cards: -1 } },
          { $limit: 14 },
        ],
        valuable: [{ $sort: { 'card.priceEur': -1, _id: 1 } }, { $limit: 5 }],
        duplicated: [{ $sort: { quantity: -1, 'card.priceEur': -1 } }, { $limit: 5 }],
        latest: [{ $match: { lastAcquiredAt: { $ne: null } } }, { $sort: { lastAcquiredAt: -1, _id: -1 } }, { $limit: 5 }],
        timeline: [
          { $project: { copies: 1 } },
          { $unwind: '$copies' },
          { $match: { 'copies.acquiredAt': { $ne: null } } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$copies.acquiredAt' } },
              copies: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
          { $limit: 36 },
        ],
        tags: [
          { $unwind: '$tags' },
          { $group: { _id: '$tags', cards: { $sum: 1 }, copies: { $sum: '$quantity' } } },
          { $sort: { cards: -1 } },
          { $limit: 12 },
        ],
      },
    },
  ], { allowDiskUse: true }).toArray();

  const t = facets?.totals?.[0] ?? {};
  const owned = t.cards ?? 0;
  const copies = t.copies ?? 0;

  /* ------------------------------------------------------------- raretés */

  // « La plus rare » se mesure sur le catalogue : la rareté la moins
  // représentée, donc la plus difficile à trouver — pas la plus chère.
  let rarest = null;
  if (catalogMatch) {
    const scarcity = await col.cards().aggregate([
      { $match: catalogMatch },
      { $group: { _id: { $ifNull: ['$rarity', 'Sans rareté'] }, catalog: { $sum: 1 } } },
      { $sort: { catalog: 1 } },
      { $limit: 6 },
    ]).toArray();

    for (const row of scarcity) {
      const hit = await col.items().find(
        { ...match, 'card.rarity': row._id === 'Sans rareté' ? null : row._id },
        { projection: { card: 1, quantity: 1, cardId: 1, seriesId: 1, setNumber: 1, lastAcquiredAt: 1, firstAcquiredAt: 1, tags: 1 } },
      ).sort({ 'card.priceEur': -1 }).limit(1).toArray();
      if (hit.length) {
        rarest = {
          card: fromItem(hit[0]),
          rarity: row._id,
          catalogCount: row.catalog,
        };
        break;
      }
    }
  }

  /* --------------------------------------------- manquantes et favoris */

  let missingTop = null;
  if (catalogMatch && scope.kind !== 'favorite' && scope.kind !== 'tag') {
    const ownedIds = await col.items().distinct('cardId', match);
    const [top] = await col.cards().find(
      { ...catalogMatch, _id: { $nin: ownedIds } },
      { projection: CARD_FIELDS },
    ).sort({ priceEur: -1 }).limit(1).toArray();
    missingTop = top ?? null;
  }

  const favoriteLists = await col.favorites().find({ userId }).sort({ createdAt: 1, _id: 1 }).limit(24).toArray();
  const favorites = [];
  for (const fav of favoriteLists) {
    const [agg] = await col.items().aggregate([
      { $match: { ...match, favoriteIds: fav._id } },
      {
        $facet: {
          sums: [{
            $group: {
              _id: null,
              cards: { $sum: 1 },
              copies: { $sum: '$quantity' },
              valueEur: { $sum: { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] } },
            },
          }],
          top: [{ $sort: { 'card.priceEur': -1 } }, { $limit: 1 }],
        },
      },
    ]).toArray();
    const sums = agg?.sums?.[0];
    favorites.push({
      _id: fav._id,
      name: fav.name,
      color: fav.color ?? null,
      emoji: fav.emoji ?? null,
      cards: sums?.cards ?? 0,
      copies: sums?.copies ?? 0,
      valueEur: round(sums?.valueEur),
      top: fromItem(agg?.top?.[0]),
    });
  }

  /* ------------------------------------------------------------- séries */

  let series = [];
  if (scope.kind === 'global') {
    const trackedMatch = { userId, tracked: true };
    if (categoryId) trackedMatch.categoryId = categoryId;
    series = (await col.userSeries()
      .find(trackedMatch, {
        projection: { seriesId: 1, name: 1, alias: 1, setNumber: 1, totalCards: 1, runs: 1, 'stats.ownedDistinct': 1, 'stats.ownedQty': 1, 'stats.completion': 1, 'stats.valueEur': 1, 'stats.missing': 1, 'stats.extraCopies': 1 },
      })
      .sort({ 'stats.completion': -1 })
      .limit(8)
      .toArray()).map((s) => ({ ...s, _id: s.seriesId }));
  }

  const missing = catalogMatch ? Math.max(0, catalog - owned) : null;

  return {
    scope: {
      kind: scope.kind,
      id: scope.id ?? null,
      name: scope.name,
      subtitle: scope.subtitle,
    },
    counts: {
      catalog: catalogMatch ? catalog : owned,
      owned,
      copies,
      singles: t.singles ?? 0,
      duplicatedCards: t.duplicatedCards ?? 0,
      duplicatedCopies: t.duplicatedCopies ?? 0,
      extraCopies: t.extraCopies ?? 0,
      maxCopies: t.maxCopies ?? 0,
      missing,
      completion: catalogMatch && catalog ? Math.round((owned / catalog) * 1000) / 10 : null,
    },
    value: {
      ownedEur: round(t.valueEur),
      distinctEur: round(t.unitValueEur),
      extraEur: round(t.extraValueEur),
      catalogEur: catalogMatch ? round(catalogValueEur) : null,
      averageEur: owned ? round((t.valueEur ?? 0) / copies) : 0,
    },
    highlights: {
      valuable: (facets?.valuable ?? []).map(fromItem),
      duplicated: (facets?.duplicated ?? []).map(fromItem),
      latest: (facets?.latest ?? []).map(fromItem),
      rarest,
      missingTop,
    },
    distribution: {
      quantities: (facets?.quantities ?? []).map((q) => ({ quantity: q._id, cards: q.cards, copies: q.copies })),
      rarities: (facets?.rarities ?? []).map((r) => ({
        rarity: r._id, cards: r.cards, copies: r.copies, valueEur: round(r.valueEur),
      })),
    },
    timeline: (facets?.timeline ?? []).map((m) => ({ month: m._id, copies: m.copies })),
    tags: (facets?.tags ?? []).map((t2) => ({ tag: t2._id, cards: t2.cards, copies: t2.copies })),
    favorites,
    series: series.map((s) => ({
      _id: s._id,
      name: s.name,
      alias: s.alias ?? null,
      setNumber: s.setNumber,
      totalCards: s.totalCards ?? 0,
      runs: s.runs ?? 1,
      owned: s.stats?.ownedDistinct ?? 0,
      copies: s.stats?.ownedQty ?? 0,
      missing: s.stats?.missing ?? 0,
      extraCopies: s.stats?.extraCopies ?? 0,
      completion: s.stats?.completion ?? 0,
      valueEur: s.stats?.valueEur ?? 0,
    })),
    levels: scope.kind === 'series' ? scope.series.stats?.levels ?? [] : null,
  };
}

export default router;
