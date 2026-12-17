import express from 'express';
import { ObjectId } from 'mongodb';
import { col } from '../db.js';
import {
  HttpError, asyncRoute, cardSnapshot, escapeRegex, oid, pageMeta, pagination,
} from '../lib.js';
import { addCopies, removeCopies } from '../collection-write.js';
import { cached, userKey } from '../cache.js';
import { canSeeCard, loadVisibleSeries, mergeUserState, userStateOf } from '../access.js';
import { refreshUserSeriesStatsMany } from '../user-stats.js';

const router = express.Router();

/**
 * Espace inventaire : confronter ce que dit l'application et ce qu'il y a
 * vraiment dans les classeurs et les boîtes.
 *
 * Deux notions structurent tout le module :
 *
 * - **en classeur** : les exemplaires qui garnissent les classeurs d'une
 *   série. Une série faite R fois range, pour chaque carte, `min(quantité, R)`
 *   exemplaires ;
 * - **supplémentaires** : tout le reste, `max(0, quantité − R)`. Ce sont les
 *   doubles qui dorment hors classeur, ceux qu'on échange ou qu'on vend.
 *
 * Ces deux mesures s'additionnent toujours au nombre d'exemplaires détenus.
 */

const MAX_LINES = 2000;
const round = (v) => Math.round((v ?? 0) * 100) / 100;

/** Ce qu'une série range en classeur, d'après ses niveaux déjà calculés. */
function binderOf(series) {
  const runs = Math.max(1, series.runs ?? 1);
  const levels = series.stats?.levels ?? [];
  let copies = 0;
  let value = 0;
  for (const l of levels) {
    if (l.level <= runs) {
      copies += l.owned;
      value += l.valueEur ?? 0;
    }
  }
  const owned = series.stats?.ownedQty ?? 0;
  return {
    runs,
    copies,
    value: round(value),
    capacity: runs * (series.totalCards ?? 0),
    extras: Math.max(0, owned - copies),
    extrasValue: round((series.stats?.valueEur ?? 0) - value),
  };
}

/*
 * Les séries d'un collectionneur se lisent dans `userSeries` : niveaux,
 * nombre de fois et compteurs y sont déjà, avec nom et code recopiés.
 */
const SERIES_FIELDS = {
  seriesId: 1, name: 1, setNumber: 1, language: 1, totalCards: 1, stats: 1, runs: 1,
  alias: 1, runLabels: 1, tracked: 1, custom: 1,
};

const stateMatch = (req) => {
  const match = { userId: req.user._id };
  if (req.scope.categoryId) match.categoryId = req.scope.categoryId;
  return match;
};

/* ---------------------------------------------------------------- synthèse */

/** Les compteurs d'ensemble de l'inventaire. */
router.get('/overview', asyncRoute(async (req, res) => {
  const userId = req.user._id;
  const payload = await cached(userKey(userId, 'inventory', 'overview', req.scope.categoryId), async () => {
    const series = await col.userSeries().find(stateMatch(req), { projection: SERIES_FIELDS }).toArray();

    const acc = {
      catalog: 0, owned: 0, copies: 0, singles: 0, duplicatedCards: 0, duplicatedCopies: 0,
      binderCopies: 0, binderCapacity: 0, extras: 0,
      ownedEur: 0, binderEur: 0, extrasEur: 0, catalogEur: 0,
      seriesOwned: 0, seriesEmpty: 0, seriesTracked: 0, seriesCustom: 0, seriesComplete: 0,
    };

    for (const s of series) {
      const st = s.stats ?? {};
      const b = binderOf(s);
      acc.catalog += s.totalCards ?? 0;
      acc.owned += st.ownedDistinct ?? 0;
      acc.copies += st.ownedQty ?? 0;
      acc.singles += st.singles ?? 0;
      acc.duplicatedCards += st.duplicatedCards ?? 0;
      acc.duplicatedCopies += st.duplicatedCopies ?? 0;
      acc.binderCopies += b.copies;
      acc.binderCapacity += b.capacity;
      acc.extras += b.extras;
      acc.ownedEur += st.valueEur ?? 0;
      acc.binderEur += b.value;
      acc.extrasEur += b.extrasValue;
      acc.catalogEur += st.catalogValueEur ?? 0;
      if ((st.ownedDistinct ?? 0) > 0) acc.seriesOwned += 1; else acc.seriesEmpty += 1;
      if (s.tracked) acc.seriesTracked += 1;
      if (s.custom) acc.seriesCustom += 1;
      if ((s.totalCards ?? 0) > 0 && (st.ownedDistinct ?? 0) >= s.totalCards) acc.seriesComplete += 1;
    }

    const [movements, openInventories, lastClosed] = await Promise.all([
      col.movements().aggregate([
        { $match: { userId, cancelled: { $ne: true } } },
        { $group: { _id: '$kind', n: { $sum: '$out.quantity' } } },
      ]).toArray(),
      col.inventories().countDocuments({ userId, status: 'open' }),
      col.inventories().find({ userId, status: 'closed' }).sort({ closedAt: -1 }).limit(1)
        .project({ closedAt: 1, scope: 1, seriesName: 1, result: 1 }).toArray(),
    ]);

    const byKind = Object.fromEntries(movements.map((m) => [m._id, m.n]));

    return {
      cards: {
        catalog: acc.catalog,
        owned: acc.owned,
        copies: acc.copies,
        singles: acc.singles,
        duplicatedCards: acc.duplicatedCards,
        duplicatedCopies: acc.duplicatedCopies,
        missing: Math.max(0, acc.catalog - acc.owned),
      },
      binder: {
        copies: acc.binderCopies,
        capacity: acc.binderCapacity,
        missing: Math.max(0, acc.binderCapacity - acc.binderCopies),
        valueEur: round(acc.binderEur),
      },
      extras: {
        copies: acc.extras,
        valueEur: round(acc.extrasEur),
      },
      series: {
        total: series.length,
        tracked: acc.seriesTracked,
        owned: acc.seriesOwned,
        empty: acc.seriesEmpty,
        complete: acc.seriesComplete,
        known: series.length - acc.seriesCustom,
        custom: acc.seriesCustom,
      },
      value: {
        ownedEur: round(acc.ownedEur),
        catalogEur: round(acc.catalogEur),
      },
      movements: {
        trade: byKind.trade ?? 0,
        gift: byKind.gift ?? 0,
        sale: byKind.sale ?? 0,
        loss: byKind.loss ?? 0,
      },
      sessions: {
        open: openInventories,
        last: lastClosed[0] ?? null,
      },
    };
  });

  res.json(payload);
}));

/* ------------------------------------------------------------- par série */

/**
 * Une ligne par série : possédée ou pas, connue ou pas, ce qu'elle range en
 * classeur et ce qui dort à côté.
 */
router.get('/series', asyncRoute(async (req, res) => {
  const page = pagination(req.query, { defaultLimit: 25, maxLimit: 200 });
  const filter = stateMatch(req);

  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q)), 'i');
    filter.$or = [{ name: rx }, { setNumber: rx }, { code: rx }, { alias: rx }];
  }
  if (req.query.tracked === 'true') filter.tracked = true;
  if (req.query.tracked === 'false') filter.tracked = { $ne: true };
  if (req.query.known === 'true') filter.custom = { $ne: true };
  if (req.query.known === 'false') filter.custom = true;
  if (req.query.owned === 'true') filter['stats.ownedDistinct'] = { $gt: 0 };
  if (req.query.owned === 'false') filter['stats.ownedDistinct'] = { $in: [0, null] };

  const sortMap = {
    name: { name: 1 },
    owned: { 'stats.ownedQty': -1, name: 1 },
    completion: { 'stats.completion': -1, name: 1 },
    value: { 'stats.valueEur': -1, name: 1 },
    missing: { 'stats.missing': -1, name: 1 },
  };
  const sort = sortMap[req.query.sort] ?? { tracked: -1, name: 1 };

  const [rows, total] = await Promise.all([
    col.userSeries().find(filter, { projection: SERIES_FIELDS })
      .sort(sort).skip(page.skip).limit(page.limit).toArray(),
    col.userSeries().countDocuments(filter),
  ]);

  const data = rows.map((s) => {
    const st = s.stats ?? {};
    const b = binderOf(s);
    return {
      _id: s.seriesId,
      name: s.name,
      alias: s.alias ?? null,
      setNumber: s.setNumber,
      language: s.language,
      totalCards: s.totalCards ?? 0,
      tracked: !!s.tracked,
      known: !s.custom,
      runs: b.runs,
      owned: st.ownedDistinct ?? 0,
      copies: st.ownedQty ?? 0,
      singles: st.singles ?? 0,
      duplicatedCards: st.duplicatedCards ?? 0,
      duplicatedCopies: st.duplicatedCopies ?? 0,
      missing: st.missing ?? Math.max(0, (s.totalCards ?? 0) - (st.ownedDistinct ?? 0)),
      completion: st.completion ?? 0,
      binderCopies: b.copies,
      binderCapacity: b.capacity,
      binderMissing: Math.max(0, b.capacity - b.copies),
      extras: b.extras,
      valueEur: st.valueEur ?? 0,
      binderValueEur: b.value,
      extrasValueEur: b.extrasValue,
      catalogValueEur: st.catalogValueEur ?? 0,
    };
  });

  res.json({ data, meta: pageMeta(page, total) });
}));

/* -------------------------------------------------------- cartes filtrées */

const SCOPES = ['all', 'binder', 'extras', 'singles', 'duplicated'];

/**
 * Les cartes de l'inventaire, selon la portée demandée.
 *
 * `scope=binder` ne retient que ce qui garnit un classeur, `scope=extras` que
 * les exemplaires en trop. `binderQty` et `extraQty` sont renvoyés pour chaque
 * carte : c'est ce qu'il faut compter dans la main, et ce qu'il faut compter
 * dans la boîte à doubles.
 */
router.get('/cards', asyncRoute(async (req, res) => {
  const page = pagination(req.query);
  const scope = SCOPES.includes(req.query.scope) ? req.query.scope : 'all';

  const userId = req.user._id;
  const match = { userId };
  if (req.query.seriesId) match.seriesId = oid(req.query.seriesId, 'série');
  else if (req.scope.categoryId) match.categoryId = req.scope.categoryId;
  if (req.query.favorite) match.favoriteIds = oid(req.query.favorite, 'favori');
  if (req.query.tag) match.tags = String(req.query.tag);
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q)), 'i');
    match.$or = [{ 'card.searchName': rx }, { 'card.number': rx }, { 'card.name': rx }];
  }

  const scopeMatch = {
    binder: { binderQty: { $gt: 0 } },
    extras: { extraQty: { $gt: 0 } },
    singles: { quantity: 1 },
    duplicated: { quantity: { $gt: 1 } },
    all: {},
  }[scope];

  const sortMap = {
    extras: { extraQty: -1, 'card.index': 1 },
    quantity: { quantity: -1, 'card.index': 1 },
    price: { 'card.priceEur': -1, 'card.index': 1 },
    name: { 'card.searchName': 1 },
    series: { setNumber: 1, 'card.index': 1 },
  };
  const sort = sortMap[req.query.sort] ?? { setNumber: 1, 'card.index': 1 };

  const pipeline = [
    { $match: match },
    {
      $lookup: {
        from: 'userSeries', localField: 'seriesId', foreignField: 'seriesId', as: 'serie',
        pipeline: [{ $match: { userId } }, { $project: { runs: 1, name: 1, tracked: 1, custom: 1 } }],
      },
    },
    { $addFields: { serie: { $first: '$serie' } } },
    {
      $addFields: {
        runs: { $max: [1, { $ifNull: ['$serie.runs', 1] }] },
      },
    },
    {
      $addFields: {
        binderQty: { $min: ['$quantity', '$runs'] },
        extraQty: { $max: [0, { $subtract: ['$quantity', '$runs'] }] },
      },
    },
    ...(Object.keys(scopeMatch).length ? [{ $match: scopeMatch }] : []),
    {
      $facet: {
        data: [{ $sort: sort }, { $skip: page.skip }, { $limit: page.limit }],
        total: [{ $count: 'n' }],
        sums: [{
          $group: {
            _id: null,
            copies: { $sum: '$quantity' },
            binder: { $sum: '$binderQty' },
            extras: { $sum: '$extraQty' },
            value: { $sum: { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] } },
            scopeValue: {
              $sum: {
                $multiply: [
                  { $ifNull: ['$card.priceEur', 0] },
                  scope === 'extras' ? '$extraQty' : scope === 'binder' ? '$binderQty' : '$quantity',
                ],
              },
            },
          },
        }],
      },
    },
  ];

  const [result] = await col.items().aggregate(pipeline, { allowDiskUse: true }).toArray();
  const total = result?.total?.[0]?.n ?? 0;
  const sums = result?.sums?.[0] ?? {};

  const data = (result?.data ?? []).map((item) => ({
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
  }));

  res.json({
    data,
    meta: { ...pageMeta(page, total), scope },
    totals: {
      cards: total,
      copies: sums.copies ?? 0,
      binder: sums.binder ?? 0,
      extras: sums.extras ?? 0,
      valueEur: round(sums.value),
      scopeValueEur: round(sums.scopeValue),
    },
  });
}));

/* -------------------------------------------------------------- anomalies */

/**
 * Les soucis détectés automatiquement, du plus gênant au simple signalement.
 *
 * On ne corrige rien ici : on montre. C'est le pointage ou une correction
 * manuelle qui tranche, parce qu'une divergence peut venir de la vraie vie
 * (carte prêtée, carte retrouvée) autant que d'une erreur de saisie.
 */
router.get('/issues', asyncRoute(async (req, res) => {
  const userId = req.user._id;
  const payload = await cached(userKey(userId, 'inventory', 'issues'), async () => {
    const issues = [];
    const push = (kind, severity, label, detail, cards) => {
      if (cards.length) issues.push({ kind, severity, label, detail, count: cards.length, cards: cards.slice(0, 50) });
    };

    const items = await col.items().find({ userId }, {
      projection: { cardId: 1, seriesId: 1, quantity: 1, copies: 1, card: 1, setNumber: 1 },
    }).toArray();

    const cardIds = items.map((i) => i.cardId);
    const cards = cardIds.length
      ? await col.cards().find({ _id: { $in: cardIds } },
        { projection: { priceEur: 1, name: 1, number: 1, seriesId: 1, ownerId: 1, published: 1 } }).toArray()
      : [];
    const byCard = new Map(cards.filter((c) => canSeeCard(c, req.user)).map((c) => [String(c._id), c]));

    // Ce que le collectionneur dit de ses séries (suivi, nombre de fois)…
    const states = await col.userSeries().find({ userId }, { projection: { seriesId: 1, name: 1, tracked: 1, runs: 1, stats: 1 } }).toArray();
    const bySeries = new Map(states.map((s) => [String(s.seriesId), { ...s, _id: s.seriesId }]));
    // … et les séries qui existent encore.
    const seriesIds = [...new Set(items.map((i) => String(i.seriesId)))].map((id) => oid(id));
    const existing = new Set((await col.series().find({ _id: { $in: seriesIds } }, { projection: { _id: 1 } }).toArray()).map((s) => String(s._id)));
    const series = states.map((s) => ({ ...s, _id: s.seriesId }));

    const label = (it) => ({
      cardId: it.cardId,
      seriesId: it.seriesId,
      number: it.card?.number ?? '—',
      name: it.card?.name ?? 'Carte inconnue',
      quantity: it.quantity,
    });

    push('carte-absente', 'erreur',
      'Cartes possédées qui n\'existent plus au catalogue',
      'La série a sans doute été réimportée ou supprimée. Ces lignes ne peuvent plus être valorisées.',
      items.filter((it) => !byCard.has(String(it.cardId))).map(label));

    push('serie-absente', 'erreur',
      'Cartes rattachées à une série disparue',
      'La série n\'existe plus : la carte ne figure dans aucun classeur.',
      items.filter((it) => !existing.has(String(it.seriesId))).map(label));

    push('exemplaires-incoherents', 'erreur',
      'Quantité et exemplaires datés qui ne concordent pas',
      'Le nombre d\'exemplaires enregistrés diffère de la quantité annoncée.',
      items.filter((it) => (it.copies?.length ?? 0) !== it.quantity).map(label));

    push('valeur-desynchronisee', 'attention',
      'Valeurs figées différentes du catalogue',
      'La copie gardée dans votre collection n\'a pas la même valeur que la carte au catalogue.',
      items.filter((it) => {
        const c = byCard.get(String(it.cardId));
        return c && (c.priceEur ?? null) !== (it.card?.priceEur ?? null);
      }).map(label));

    push('sans-valeur', 'attention',
      'Cartes possédées sans valeur connue',
      'Elles ne comptent pour rien dans la valorisation de votre collection.',
      items.filter((it) => (it.card?.priceEur ?? null) === null).map(label));

    push('serie-non-suivie', 'info',
      'Cartes possédées dans une série non suivie',
      'Elles comptent dans vos totaux mais n\'apparaissent pas dans « Mes séries ».',
      items.filter((it) => {
        const s = bySeries.get(String(it.seriesId));
        return s && !s.tracked;
      }).map(label));

    // Doubles dormants : de quoi refaire la série une fois de plus.
    const refaisables = series.filter((s) => {
      const full = bySeries.get(String(s._id));
      return full && (s.runs ?? 1) < 2;
    });
    const withExtras = [];
    for (const s of refaisables) {
      const full = bySeries.get(String(s._id));
      const second = (full?.stats?.levels ?? []).find((l) => l.level === 2);
      if (second && second.owned > 0) {
        withExtras.push({
          seriesId: s._id, number: full.name, name: `${second.owned} cartes en double`, quantity: second.owned,
        });
      }
    }
    push('refaisable', 'info',
      'Séries que vos doubles permettraient de refaire',
      'Déclarez-les dans les réglages de la série pour les suivre comme un deuxième classeur.',
      withExtras);

    /* Écarts laissés ouverts par un pointage. */
    const open = await col.inventories().find(
      { userId, status: 'closed', 'result.unresolved': { $gt: 0 } },
      { projection: { seriesName: 1, scope: 1, closedAt: 1, lines: 1, result: 1 } },
    ).sort({ closedAt: -1 }).limit(20).toArray();

    const gaps = [];
    for (const session of open) {
      for (const line of session.lines ?? []) {
        if (line.counted === null || line.counted === undefined) continue;
        if (line.counted === line.expected || line.resolved) continue;
        gaps.push({
          cardId: line.cardId,
          number: line.number,
          name: line.name,
          quantity: line.counted,
          expected: line.expected,
          session: session.seriesName ?? 'Inventaire',
        });
      }
    }
    push('ecart-pointage', 'erreur',
      'Écarts constatés au pointage et non tranchés',
      'Comptés sur place, ils ne correspondent pas à ce que dit l\'application.',
      gaps);

    const losses = await col.movements().find(
      { userId, kind: 'loss', cancelled: { $ne: true } },
      { projection: { out: 1, at: 1, note: 1 } },
    ).sort({ at: -1 }).limit(50).toArray();

    push('perte', 'attention',
      'Cartes déclarées perdues',
      'Retirées de la collection après un pointage ou une déclaration.',
      losses.map((m) => ({
        cardId: m.out.cardId,
        seriesId: m.out.seriesId,
        number: m.out.card?.number ?? '—',
        name: m.out.card?.name ?? 'Carte',
        quantity: m.out.quantity,
        at: m.at,
      })));

    const order = { erreur: 0, attention: 1, info: 2 };
    issues.sort((a, b) => order[a.severity] - order[b.severity] || b.count - a.count);

    return {
      issues,
      totals: {
        erreurs: issues.filter((i) => i.severity === 'erreur').reduce((n, i) => n + i.count, 0),
        attentions: issues.filter((i) => i.severity === 'attention').reduce((n, i) => n + i.count, 0),
        infos: issues.filter((i) => i.severity === 'info').reduce((n, i) => n + i.count, 0),
      },
    };
  });

  res.json(payload);
}));

/* ---------------------------------------------------------- pointages */

const SESSION_SCOPES = ['binder', 'extras', 'all'];

/**
 * Ouvre un pointage : l'application fige ce qu'elle croit détenir, vous
 * comptez les vraies cartes, et l'écart se lit ensuite ligne par ligne.
 */
router.post('/sessions', asyncRoute(async (req, res) => {
  const userId = req.user._id;
  const scope = SESSION_SCOPES.includes(req.body?.scope) ? req.body.scope : 'binder';
  const seriesId = req.body?.seriesId ? oid(req.body.seriesId, 'série') : null;

  const series = seriesId
    ? mergeUserState(await loadVisibleSeries(seriesId, req.user), await userStateOf(userId, seriesId), userId)
    : null;

  const match = seriesId ? { userId, seriesId } : stateMatch(req);
  const runs = Math.max(1, series?.runs ?? 1);

  const items = await col.items()
    .find(match, { projection: { cardId: 1, seriesId: 1, quantity: 1, card: 1, setNumber: 1 } })
    .sort({ setNumber: 1, 'card.index': 1 })
    .limit(MAX_LINES + 1)
    .toArray();

  if (items.length > MAX_LINES) {
    throw new HttpError(400, `Un pointage porte sur ${MAX_LINES} cartes au maximum — choisissez une série`);
  }
  if (!items.length) throw new HttpError(400, 'Rien à pointer : aucune carte possédée dans cette sélection');

  // Sans série en contexte, chaque carte suit le `runs` de la sienne.
  const runsBySeries = new Map();
  if (!seriesId) {
    const all = await col.userSeries().find({ userId }, { projection: { seriesId: 1, runs: 1 } }).toArray();
    for (const s of all) runsBySeries.set(String(s.seriesId), Math.max(1, s.runs ?? 1));
  }

  const lines = [];
  for (const it of items) {
    const r = seriesId ? runs : runsBySeries.get(String(it.seriesId)) ?? 1;
    const binder = Math.min(it.quantity, r);
    const extras = Math.max(0, it.quantity - r);
    const expected = scope === 'binder' ? binder : scope === 'extras' ? extras : it.quantity;
    if (expected <= 0) continue;
    lines.push({
      _id: new ObjectId(),
      cardId: it.cardId,
      seriesId: it.seriesId,
      number: it.card?.number ?? '—',
      name: it.card?.name ?? 'Carte',
      index: it.card?.index ?? 0,
      image: it.card?.image ?? null,
      priceEur: it.card?.priceEur ?? null,
      quantity: it.quantity,
      expected,
      counted: null,
      resolved: false,
    });
  }

  if (!lines.length) throw new HttpError(400, 'Rien à pointer dans cette portée');

  const doc = {
    userId,
    scope,
    seriesId,
    seriesName: series?.name ?? 'Toutes les séries',
    runs,
    status: 'open',
    startedAt: new Date(),
    closedAt: null,
    expectedCopies: lines.reduce((n, l) => n + l.expected, 0),
    countedCopies: 0,
    lines,
    result: null,
    note: null,
  };

  const { insertedId } = await col.inventories().insertOne(doc);
  res.status(201).json({ ...doc, _id: insertedId });
}));

router.get('/sessions', asyncRoute(async (req, res) => {
  const page = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const filter = { userId: req.user._id };
  if (req.query.status) filter.status = String(req.query.status);

  const [rows, total] = await Promise.all([
    col.inventories().find(filter, { projection: { lines: 0 } })
      .sort({ startedAt: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.inventories().countDocuments(filter),
  ]);

  res.json({ data: rows, meta: pageMeta(page, total) });
}));

router.get('/sessions/:id', asyncRoute(async (req, res) => {
  const session = await col.inventories().findOne({ _id: oid(req.params.id, 'pointage'), userId: req.user._id });
  if (!session) throw new HttpError(404, 'Pointage introuvable');
  res.json(session);
}));

/** Saisie du comptage réel d'une ligne. */
router.patch('/sessions/:id/lines/:lineId', asyncRoute(async (req, res) => {
  const _id = oid(req.params.id, 'pointage');
  const lineId = oid(req.params.lineId, 'ligne');
  const session = await col.inventories().findOne({ _id, userId: req.user._id });
  if (!session) throw new HttpError(404, 'Pointage introuvable');
  if (session.status !== 'open') throw new HttpError(400, 'Ce pointage est clôturé');

  const raw = req.body?.counted;
  let counted = null;
  if (raw !== null && raw !== undefined && raw !== '') {
    counted = Number.parseInt(raw, 10);
    if (!Number.isInteger(counted) || counted < 0 || counted > 999) {
      throw new HttpError(400, 'Le comptage doit être un entier entre 0 et 999');
    }
  }

  const lines = session.lines.map((l) => (String(l._id) === String(lineId) ? { ...l, counted } : l));
  const countedCopies = lines.reduce((n, l) => n + (l.counted ?? 0), 0);

  await col.inventories().updateOne({ _id, userId: req.user._id }, { $set: { lines, countedCopies } });
  res.json({ lineId, counted, countedCopies });
}));

/** Marque d'un coup toutes les lignes non pointées comme conformes. */
router.post('/sessions/:id/confirm-rest', asyncRoute(async (req, res) => {
  const _id = oid(req.params.id, 'pointage');
  const session = await col.inventories().findOne({ _id, userId: req.user._id });
  if (!session) throw new HttpError(404, 'Pointage introuvable');
  if (session.status !== 'open') throw new HttpError(400, 'Ce pointage est clôturé');

  const lines = session.lines.map((l) => (l.counted === null || l.counted === undefined
    ? { ...l, counted: l.expected }
    : l));
  const countedCopies = lines.reduce((n, l) => n + (l.counted ?? 0), 0);

  await col.inventories().updateOne({ _id, userId: req.user._id }, { $set: { lines, countedCopies } });
  res.json({ confirmed: lines.length, countedCopies });
}));

/**
 * Clôture le pointage.
 *
 * `apply: true` aligne la collection sur ce qui a été compté : les manques
 * sortent comme **pertes** (traçables et annulables), les surplus rentrent
 * comme exemplaires retrouvés. Sinon les écarts restent ouverts et
 * ressortent dans les anomalies, à trancher plus tard.
 */
router.post('/sessions/:id/close', asyncRoute(async (req, res) => {
  const userId = req.user._id;
  const _id = oid(req.params.id, 'pointage');
  const session = await col.inventories().findOne({ _id, userId });
  if (!session) throw new HttpError(404, 'Pointage introuvable');
  if (session.status !== 'open') throw new HttpError(400, 'Ce pointage est déjà clôturé');

  const apply = req.body?.apply === true;
  const result = {
    lines: session.lines.length,
    pointees: 0, conformes: 0, manquants: 0, surplus: 0,
    cartesManquantes: 0, cartesSurplus: 0,
    ajustees: 0, unresolved: 0,
  };

  const touched = new Set();
  const lines = [];

  for (const line of session.lines) {
    const counted = line.counted;
    if (counted === null || counted === undefined) { lines.push(line); continue; }

    result.pointees += 1;
    const gap = counted - line.expected;
    if (gap === 0) { result.conformes += 1; lines.push({ ...line, resolved: true }); continue; }

    if (gap < 0) { result.manquants += 1; result.cartesManquantes += -gap; }
    else { result.surplus += 1; result.cartesSurplus += gap; }

    if (!apply) { result.unresolved += 1; lines.push({ ...line, resolved: false }); continue; }

    const card = await col.cards().findOne({ _id: line.cardId });
    if (!canSeeCard(card, req.user)) { result.unresolved += 1; lines.push({ ...line, resolved: false }); continue; }

    if (gap < 0) {
      // Sortie tracée : on saura d'où vient la différence, et on peut revenir dessus.
      const movement = {
        userId,
        categoryId: card.categoryId ?? null,
        kind: 'loss',
        at: new Date(),
        out: {
          cardId: card._id,
          seriesId: card.seriesId,
          setNumber: card.setNumber,
          quantity: -gap,
          card: cardSnapshot(card),
        },
        in: null,
        person: null,
        place: null,
        note: `Écart constaté au pointage du ${new Date().toLocaleDateString('fr-FR')}`,
        priceEur: null,
        cancelled: false,
        inventoryId: _id,
        createdAt: new Date(),
      };
      const { insertedId } = await col.movements().insertOne(movement);
      try {
        await removeCopies(userId, card._id, -gap);
      } catch {
        await col.movements().deleteOne({ _id: insertedId, userId });
        result.unresolved += 1;
        lines.push({ ...line, resolved: false });
        continue;
      }
    } else {
      await addCopies(userId, card, gap, { note: 'Exemplaire retrouvé au pointage' });
    }

    touched.add(String(card.seriesId));
    result.ajustees += 1;
    lines.push({ ...line, resolved: true });
  }

  if (touched.size) await refreshUserSeriesStatsMany(userId, [...touched]);

  await col.inventories().updateOne({ _id, userId }, {
    $set: {
      status: 'closed',
      closedAt: new Date(),
      applied: apply,
      lines,
      result,
      note: typeof req.body?.note === 'string' ? req.body.note.slice(0, 600) : null,
    },
  });

  res.json({ ...result, applied: apply });
}));

/** Abandonne un pointage sans rien changer à la collection. */
router.post('/sessions/:id/abandon', asyncRoute(async (req, res) => {
  const _id = oid(req.params.id, 'pointage');
  const session = await col.inventories().findOne({ _id, userId: req.user._id }, { projection: { status: 1 } });
  if (!session) throw new HttpError(404, 'Pointage introuvable');
  if (session.status !== 'open') throw new HttpError(400, 'Ce pointage est déjà clôturé');

  await col.inventories().updateOne({ _id, userId: req.user._id }, { $set: { status: 'abandoned', closedAt: new Date() } });
  res.json({ abandoned: true });
}));

export default router;
