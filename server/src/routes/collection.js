import express from 'express';
import { ObjectId } from 'mongodb';
import { col } from '../db.js';
import {
  HttpError, asyncRoute, cardSnapshot, escapeRegex, normalize, oid,
  pageMeta, pagination, parseCardRef, refreshSeriesStats, refreshSeriesStatsMany,
} from '../lib.js';
import { collectionMatch, collectionSort } from '../query.js';
import {
  collectionTemplate, exportCollection, importCollectionEntries,
  importCollectionPayload, parseBulkText,
} from '../collection-io.js';
import {
  addCopies, loadCard, persist, recompute, removeCopiesOfLine, toDate,
} from '../collection-write.js';
import { cached } from '../cache.js';

const router = express.Router();
const MAX_LINES = 10;

/* ------------------------------------------- export / import / saisie en masse */

/** Sauvegarde complète de la collection, au format réimportable. */
router.get('/export', asyncRoute(async (req, res) => {
  const data = await exportCollection();
  if (req.query.download !== '0') {
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    res.setHeader('Content-Disposition', `attachment; filename="ma-collection-${stamp}.json"`);
  }
  res.json(data);
}));

/** Modèle de fichier, à remplir pour déclarer des cartes déjà possédées. */
router.get('/template', (req, res) => {
  res.setHeader('Content-Disposition', 'attachment; filename="modele-cartes-possedees.json"');
  res.json(collectionTemplate());
});

/**
 * Recharge une collection exportée.
 * body : { payload, mode: 'merge' | 'replace' | 'set' }
 *
 * Le format est contrôlé avant toute écriture : un fichier non conforme est
 * refusé en entier, avec le détail des problèmes, et la collection reste
 * intacte.
 */
router.post('/import', asyncRoute(async (req, res) => {
  const mode = ['merge', 'replace', 'set'].includes(req.body?.mode) ? req.body.mode : 'merge';
  const payload = req.body?.payload ?? req.body;
  try {
    res.json(await importCollectionPayload(payload, { mode }));
  } catch (err) {
    const e = new HttpError(400, err.message);
    if (err.details) e.details = err.details;
    throw e;
  }
}));

/**
 * Saisie rapide de cartes déjà possédées, une référence par ligne.
 * body : { text, setNumber?, mode? } — « 001 x5 », « 51/103 », « DLR-7 x2 »…
 */
router.post('/bulk', asyncRoute(async (req, res) => {
  const entries = parseBulkText(req.body?.text);
  if (!entries.length) throw new HttpError(400, 'Aucune référence reconnue');
  if (entries.length > 2000) throw new HttpError(400, '2000 références maximum par envoi');
  const mode = ['merge', 'set'].includes(req.body?.mode) ? req.body.mode : 'merge';
  const setNumber = req.body?.setNumber ? String(req.body.setNumber) : null;
  res.json(await importCollectionEntries(entries, {
    mode,
    defaultSet: setNumber,
    batchNote: `Saisie rapide de ${entries.length} référence(s)`,
  }));
}));

/* ------------------------------------------------- vue globale possédée */

/**
 * Toutes les cartes possédées, hors contexte de série.
 *
 * La requête porte directement sur `items` : filtres et tri tombent sur des
 * champs indexés, et seuls les documents de la page sont remis en forme.
 * Le total et les sommes sont servis à part (/summary) pour ne pas retarder
 * l'affichage de la grille.
 */
/**
 * Résout le filtre d'une recherche : on tente d'abord le préfixe (servi par
 * l'index), et on bascule sur « contient » seulement s'il ne ressort rien.
 */
async function resolveMatch(query) {
  const { match } = collectionMatch(query);
  if (!query.q) return match;
  const hit = await col.items().findOne(match, { projection: { _id: 1 } });
  if (hit) return match;
  return collectionMatch(query, { contains: true }).match;
}

/** Nombre total de la sélection : exact, mais mis en cache et estimé si possible. */
async function countFor(match) {
  if (!Object.keys(match).length) {
    return col.items().estimatedDocumentCount();
  }
  return cached(`count:${JSON.stringify(match)}`, () => col.items().countDocuments(match));
}

router.get('/cards', asyncRoute(async (req, res) => {
  const page = pagination(req.query);
  const match = await resolveMatch(req.query);
  const { sort, key, dir } = collectionSort(req.query);

  const [rows, total] = await Promise.all([
    col.items()
      .find(match)
      .sort(sort)
      .skip(page.skip)
      .limit(page.limit)
      .toArray(),
    countFor(match),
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

  res.json({ data, meta: { ...pageMeta(page, total), sort: key, dir } });
}));

/**
 * Totaux de la sélection courante, avec le même vocabulaire que les séries :
 * `copies` = `singles` + `duplicatedCopies`.
 *
 * Sans filtre, tout se déduit des compteurs déjà tenus par série : inutile de
 * parcourir la collection.
 */
const GROUP_SUMMARY = {
  _id: null,
  distinct: { $sum: 1 },
  copies: { $sum: '$quantity' },
  singles: { $sum: { $cond: [{ $eq: ['$quantity', 1] }, 1, 0] } },
  duplicatedCards: { $sum: { $cond: [{ $gt: ['$quantity', 1] }, 1, 0] } },
  duplicatedCopies: { $sum: { $cond: [{ $gt: ['$quantity', 1] }, '$quantity', 0] } },
  value: { $sum: { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] } },
  duplicatedValue: {
    $sum: {
      $cond: [
        { $gt: ['$quantity', 1] },
        { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] },
        0,
      ],
    },
  },
};

const shapeSummary = (row) => ({
  distinct: row?.distinct ?? 0,
  copies: row?.copies ?? 0,
  singles: row?.singles ?? 0,
  duplicatedCards: row?.duplicatedCards ?? 0,
  duplicatedCopies: row?.duplicatedCopies ?? 0,
  valueEur: Math.round((row?.value ?? 0) * 100) / 100,
  duplicatedValueEur: Math.round((row?.duplicatedValue ?? 0) * 100) / 100,
});

router.get('/summary', asyncRoute(async (req, res) => {
  const match = await resolveMatch(req.query);

  if (!Object.keys(match).length) {
    const summary = await cached('summary:all', async () => {
      const [row] = await col.series().aggregate([
        {
          $group: {
            _id: null,
            distinct: { $sum: { $ifNull: ['$stats.ownedDistinct', 0] } },
            copies: { $sum: { $ifNull: ['$stats.ownedQty', 0] } },
            singles: { $sum: { $ifNull: ['$stats.singles', 0] } },
            duplicatedCards: { $sum: { $ifNull: ['$stats.duplicatedCards', 0] } },
            duplicatedCopies: { $sum: { $ifNull: ['$stats.duplicatedCopies', 0] } },
            value: { $sum: { $ifNull: ['$stats.valueEur', 0] } },
            duplicatedValue: { $sum: { $ifNull: ['$stats.duplicatedValueEur', 0] } },
          },
        },
      ]).toArray();
      return shapeSummary(row);
    });
    return res.json(summary);
  }

  const summary = await cached(`summary:${JSON.stringify(match)}`, async () => {
    const [row] = await col.items()
      .aggregate([{ $match: match }, { $group: GROUP_SUMMARY }], { allowDiskUse: true })
      .toArray();
    return shapeSummary(row);
  });

  res.json(summary);
}));

router.get('/tags', asyncRoute(async (_req, res) => {
  // distinct() s'appuie sur l'index { tags: 1 } ; chaque comptage aussi.
  const names = (await col.items().distinct('tags')).filter(Boolean).slice(0, 200);
  const counts = await Promise.all(names.map((name) => col.items().countDocuments({ tags: name })));
  const data = names
    .map((name, i) => ({ name, count: counts[i] }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'fr'));
  res.json({ data });
}));

/**
 * Répartition des doublons, pour alimenter les filtres du module « Doublons » :
 * par série, et par niveau de duplication (2 fois, 3 fois, 4 fois…).
 *
 * Les niveaux sont cumulatifs : le niveau 3 compte les cartes détenues au
 * moins 3 fois, donc une carte en 4 exemplaires apparaît aux niveaux 2, 3 et 4.
 */
router.get('/duplicates/facets', asyncRoute(async (_req, res) => {
  const facets = await cached('dup:facets', async () => {
    const [bySeries, byQuantity] = await Promise.all([
      col.items().aggregate([
        { $match: { quantity: { $gt: 1 } } },
        {
          $group: {
            _id: '$seriesId',
            setNumber: { $first: '$setNumber' },
            name: { $first: '$card.seriesName' },
            cards: { $sum: 1 },
            copies: { $sum: '$quantity' },
            value: { $sum: { $multiply: [{ $ifNull: ['$card.priceEur', 0] }, '$quantity'] } },
            maxCopies: { $max: '$quantity' },
          },
        },
        { $sort: { copies: -1 } },
        { $limit: 300 },
      ], { allowDiskUse: true }).toArray(),

      col.items().aggregate([
        { $match: { quantity: { $gt: 1 } } },
        { $group: { _id: '$quantity', cards: { $sum: 1 }, copies: { $sum: '$quantity' } } },
        { $sort: { _id: 1 } },
      ], { allowDiskUse: true }).toArray(),
    ]);

    const maxCopies = byQuantity.reduce((m, r) => Math.max(m, r._id ?? 0), 0);
    const levels = [];
    for (let min = 2; min <= maxCopies; min += 1) {
      const rows = byQuantity.filter((r) => (r._id ?? 0) >= min);
      levels.push({
        minCopies: min,
        cards: rows.reduce((n, r) => n + r.cards, 0),
        copies: rows.reduce((n, r) => n + r.copies, 0),
      });
    }

    return {
      maxCopies,
      levels,
      series: bySeries.map((s) => ({
        seriesId: s._id,
        setNumber: s.setNumber,
        name: s.name ?? `Série ${s.setNumber}`,
        cards: s.cards,
        copies: s.copies,
        maxCopies: s.maxCopies,
        valueEur: Math.round((s.value ?? 0) * 100) / 100,
      })),
    };
  });

  res.json(facets);
}));

/* ------------------------------------------------ résolution de référence */

/**
 * GET /api/collection/resolve?ref=51/103[&seriesId=...]
 * Accepte « 51/103 », « 51 » (avec série en contexte), « DLR-51 » ou un nom.
 */
router.get('/resolve', asyncRoute(async (req, res) => {
  const parsed = parseCardRef(req.query.ref);
  if (parsed.kind === 'empty') throw new HttpError(400, 'Référence vide');

  const contextId = req.query.seriesId ? oid(req.query.seriesId, 'série') : null;

  const findSeries = async (token) => {
    const t = String(token);
    const list = await col.series()
      .find({ $or: [{ setNumber: t }, { code: t.toUpperCase() }, { printedTotal: Number(t) || -1 }] })
      .sort({ tracked: -1, name: 1 })
      .limit(10)
      .toArray();
    return list;
  };

  let seriesId = contextId;
  let seriesCandidates = [];

  if (parsed.kind === 'ref' || parsed.kind === 'code') {
    const token = parsed.kind === 'ref' ? parsed.setToken : parsed.code;
    const list = await findSeries(token);
    if (!list.length) throw new HttpError(404, `Aucune série « ${token} » importée`);
    const inContext = contextId && list.find((s) => String(s._id) === String(contextId));
    if (inContext) seriesId = inContext._id;
    else if (list.length === 1) seriesId = list[0]._id;
    else {
      const tracked = list.filter((s) => s.tracked);
      if (tracked.length === 1) seriesId = tracked[0]._id;
      else { seriesCandidates = list; seriesId = null; }
    }
  }

  if (parsed.kind === 'index' && !seriesId) {
    throw new HttpError(400, 'Précisez la série : « 51/103 » ou choisissez une série', { needSeries: true });
  }

  if (seriesCandidates.length) {
    return res.json({
      ambiguous: true,
      index: parsed.index,
      seriesCandidates: seriesCandidates.map((s) => ({
        _id: s._id, name: s.name, setNumber: s.setNumber, code: s.code, language: s.language, tracked: !!s.tracked,
      })),
    });
  }

  let cards;
  if (parsed.kind === 'name') {
    const rx = new RegExp(escapeRegex(normalize(parsed.name)), 'i');
    const filter = { searchName: rx };
    if (seriesId) filter.seriesId = seriesId;
    cards = await col.cards().find(filter).sort({ setNumber: 1, index: 1 }).limit(12).toArray();
    if (!cards.length) throw new HttpError(404, `Aucune carte « ${parsed.name} »`);
  } else {
    const card = await col.cards().findOne({ seriesId, index: parsed.index });
    if (!card) {
      const series = await col.series().findOne({ _id: seriesId }, { projection: { name: 1, totalCards: 1 } });
      throw new HttpError(404, `Carte n°${parsed.index} absente de « ${series?.name ?? 'cette série'} » (${series?.totalCards ?? '?'} cartes)`);
    }
    cards = [card];
  }

  const items = await col.items()
    .find({ cardId: { $in: cards.map((c) => c._id) } })
    .project({ cardId: 1, quantity: 1, tags: 1, favoriteIds: 1, lastAcquiredAt: 1 })
    .toArray();
  const byCard = new Map(items.map((i) => [String(i.cardId), i]));

  const data = cards.map((c) => ({
    ...c,
    quantity: byCard.get(String(c._id))?.quantity ?? 0,
    owned: (byCard.get(String(c._id))?.quantity ?? 0) > 0,
    tags: byCard.get(String(c._id))?.tags ?? [],
    favoriteIds: byCard.get(String(c._id))?.favoriteIds ?? [],
    lastAcquiredAt: byCard.get(String(c._id))?.lastAcquiredAt ?? null,
  }));

  res.json(data.length === 1 ? { card: data[0] } : { multiple: true, cards: data });
}));

/* ------------------------------------------------------- lots d'ajout */

/**
 * POST /api/collection/batches
 * body : { lines: [{ cardId, quantity, acquiredAt, note }], note, tags, favoriteIds }
 * Un lot = une validation de la fenêtre d'ajout ; il reste consultable
 * et modifiable après coup (correction, remplacement, suppression).
 */
router.post('/batches', asyncRoute(async (req, res) => {
  const rawLines = Array.isArray(req.body?.lines) ? req.body.lines : [];
  if (!rawLines.length) throw new HttpError(400, 'Aucune carte à ajouter');
  if (rawLines.length > MAX_LINES) throw new HttpError(400, `${MAX_LINES} cartes maximum par lot`);

  const batchId = new ObjectId();
  const lines = [];
  const touchedSeries = [];

  for (const raw of rawLines) {
    const card = await loadCard(raw.cardId);
    const lineId = new ObjectId();
    const quantity = Math.max(1, Math.min(99, Number(raw.quantity) || 1));
    const acquiredAt = toDate(raw.acquiredAt);

    const { previousQuantity } = await addCopies(card, quantity, {
      acquiredAt, note: raw.note ?? null, batchId, lineId,
    });

    const tags = Array.isArray(raw.tags) ? raw.tags.map(String).slice(0, 20) : [];
    const favoriteIds = Array.isArray(raw.favoriteIds) ? raw.favoriteIds.map((f) => oid(f, 'favori')) : [];
    if (tags.length || favoriteIds.length) {
      await col.items().updateOne(
        { cardId: card._id },
        { $addToSet: { tags: { $each: tags }, favoriteIds: { $each: favoriteIds } } },
      );
    }

    lines.push({
      _id: lineId,
      cardId: card._id,
      seriesId: card.seriesId,
      quantity,
      acquiredAt,
      note: raw.note ?? null,
      previousQuantity,
      wasNew: previousQuantity === 0,
      card: cardSnapshot(card),
    });
    touchedSeries.push(card.seriesId);
  }

  const batch = {
    _id: batchId,
    createdAt: new Date(),
    note: typeof req.body.note === 'string' ? req.body.note.slice(0, 500) : null,
    lines,
    totals: {
      lines: lines.length,
      copies: lines.reduce((s, l) => s + l.quantity, 0),
      newCards: lines.filter((l) => l.wasNew).length,
      valueEur: Math.round(lines.reduce((s, l) => s + (l.card.priceEur ?? 0) * l.quantity, 0) * 100) / 100,
    },
  };
  await col.batches().insertOne(batch);
  await refreshSeriesStatsMany(touchedSeries);

  res.status(201).json(batch);
}));

router.get('/batches', asyncRoute(async (req, res) => {
  const page = pagination(req.query, { defaultLimit: 20 });
  const [data, total] = await Promise.all([
    col.batches().find({}).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.batches().countDocuments({}),
  ]);
  res.json({ data, meta: pageMeta(page, total) });
}));

router.get('/batches/:id', asyncRoute(async (req, res) => {
  const batch = await col.batches().findOne({ _id: oid(req.params.id, 'lot') });
  if (!batch) throw new HttpError(404, 'Lot introuvable');

  const items = await col.items()
    .find({ cardId: { $in: batch.lines.map((l) => l.cardId) } })
    .project({ cardId: 1, quantity: 1 })
    .toArray();
  const byCard = new Map(items.map((i) => [String(i.cardId), i.quantity]));

  res.json({
    ...batch,
    lines: batch.lines.map((l) => ({ ...l, currentQuantity: byCard.get(String(l.cardId)) ?? 0 })),
  });
}));

/** Corrige une ligne : quantité, date, note, ou remplacement de carte. */
router.patch('/batches/:id/lines/:lineId', asyncRoute(async (req, res) => {
  const batchId = oid(req.params.id, 'lot');
  const lineId = oid(req.params.lineId, 'ligne');
  const batch = await col.batches().findOne({ _id: batchId });
  if (!batch) throw new HttpError(404, 'Lot introuvable');
  const line = batch.lines.find((l) => String(l._id) === String(lineId));
  if (!line) throw new HttpError(404, 'Ligne introuvable');

  const replacing = req.body.cardId && String(req.body.cardId) !== String(line.cardId);
  const card = replacing ? await loadCard(req.body.cardId) : await loadCard(line.cardId);
  const quantity = req.body.quantity !== undefined
    ? Math.max(1, Math.min(99, Number(req.body.quantity) || 1))
    : line.quantity;
  const acquiredAt = req.body.acquiredAt !== undefined ? toDate(req.body.acquiredAt) : line.acquiredAt;
  const note = req.body.note !== undefined ? (req.body.note ?? null) : line.note;

  // On défait la contribution d'origine, puis on réapplique la version corrigée.
  await removeCopiesOfLine(line.cardId, batchId, lineId);
  const { previousQuantity } = await addCopies(card, quantity, { acquiredAt, note, batchId, lineId });

  const nextLine = {
    ...line,
    cardId: card._id,
    seriesId: card.seriesId,
    quantity,
    acquiredAt,
    note,
    previousQuantity,
    wasNew: previousQuantity === 0,
    card: cardSnapshot(card),
    editedAt: new Date(),
  };

  const lines = batch.lines.map((l) => (String(l._id) === String(lineId) ? nextLine : l));
  await col.batches().updateOne({ _id: batchId }, {
    $set: {
      lines,
      'totals.copies': lines.reduce((s, l) => s + l.quantity, 0),
      'totals.valueEur': Math.round(lines.reduce((s, l) => s + (l.card.priceEur ?? 0) * l.quantity, 0) * 100) / 100,
      updatedAt: new Date(),
    },
  });

  await refreshSeriesStatsMany([line.seriesId, card.seriesId]);
  res.json({ ...batch, lines });
}));

router.delete('/batches/:id/lines/:lineId', asyncRoute(async (req, res) => {
  const batchId = oid(req.params.id, 'lot');
  const lineId = oid(req.params.lineId, 'ligne');
  const batch = await col.batches().findOne({ _id: batchId });
  if (!batch) throw new HttpError(404, 'Lot introuvable');
  const line = batch.lines.find((l) => String(l._id) === String(lineId));
  if (!line) throw new HttpError(404, 'Ligne introuvable');

  await removeCopiesOfLine(line.cardId, batchId, lineId);
  const lines = batch.lines.filter((l) => String(l._id) !== String(lineId));

  if (!lines.length) {
    await col.batches().deleteOne({ _id: batchId });
  } else {
    await col.batches().updateOne({ _id: batchId }, {
      $set: {
        lines,
        'totals.lines': lines.length,
        'totals.copies': lines.reduce((s, l) => s + l.quantity, 0),
        'totals.valueEur': Math.round(lines.reduce((s, l) => s + (l.card.priceEur ?? 0) * l.quantity, 0) * 100) / 100,
        updatedAt: new Date(),
      },
    });
  }

  await refreshSeriesStats(line.seriesId);
  res.json({ removed: true, remaining: lines.length });
}));

/** Annule le lot entier (retire tous les exemplaires qu'il a apportés). */
router.delete('/batches/:id', asyncRoute(async (req, res) => {
  const batchId = oid(req.params.id, 'lot');
  const batch = await col.batches().findOne({ _id: batchId });
  if (!batch) throw new HttpError(404, 'Lot introuvable');

  for (const line of batch.lines) await removeCopiesOfLine(line.cardId, batchId, line._id);
  await col.batches().deleteOne({ _id: batchId });
  await refreshSeriesStatsMany(batch.lines.map((l) => l.seriesId));

  res.json({ cancelled: true, lines: batch.lines.length });
}));

/* ----------------------------------------------------- une carte possédée */

router.get('/cards/:cardId', asyncRoute(async (req, res) => {
  const cardId = oid(req.params.cardId, 'carte');
  const [card, item] = await Promise.all([
    col.cards().findOne({ _id: cardId }),
    col.items().findOne({ cardId }),
  ]);
  if (!card) throw new HttpError(404, 'Carte introuvable');
  res.json({
    ...card,
    quantity: item?.quantity ?? 0,
    owned: (item?.quantity ?? 0) > 0,
    tags: item?.tags ?? [],
    favoriteIds: item?.favoriteIds ?? [],
    copies: item?.copies ?? [],
    note: item?.note ?? null,
    firstAcquiredAt: item?.firstAcquiredAt ?? null,
    lastAcquiredAt: item?.lastAcquiredAt ?? null,
  });
}));

/** Quantité, tags, favoris et note d'une carte de la collection. */
router.patch('/cards/:cardId', asyncRoute(async (req, res) => {
  const card = await loadCard(req.params.cardId);
  let item = await col.items().findOne({ cardId: card._id });

  if (!item) {
    const wanted = req.body.quantity !== undefined ? Number(req.body.quantity) : 1;
    if (wanted <= 0) throw new HttpError(400, 'Carte absente de la collection');
    ({ item } = await addCopies(card, wanted, { acquiredAt: req.body.acquiredAt }));
  }

  const set = { updatedAt: new Date() };
  let copies = item.copies ?? [];

  if (req.body.quantity !== undefined) {
    const target = Math.max(0, Math.min(999, Number(req.body.quantity) || 0));
    if (target > copies.length) {
      const date = toDate(req.body.acquiredAt);
      copies = [...copies, ...Array.from({ length: target - copies.length }, () => ({
        _id: new ObjectId(), acquiredAt: date, note: null, batchId: null, lineId: null,
      }))];
    } else if (target < copies.length) {
      copies = copies.slice().sort((a, b) => a.acquiredAt - b.acquiredAt).slice(0, target);
    }
  }

  if (Array.isArray(req.body.tags)) {
    set.tags = [...new Set(req.body.tags.map((t) => String(t).trim()).filter(Boolean))].slice(0, 20);
  }
  if (Array.isArray(req.body.favoriteIds)) {
    set.favoriteIds = [...new Set(req.body.favoriteIds.map((f) => String(f)))].map((f) => oid(f, 'favori'));
  }
  if (req.body.note !== undefined) set.note = req.body.note ? String(req.body.note).slice(0, 1000) : null;

  const merged = recompute({ ...item, copies });
  if (merged.quantity === 0) {
    await col.items().deleteOne({ _id: item._id });
    await refreshSeriesStats(card.seriesId);
    return res.json({ removed: true, cardId: card._id, quantity: 0 });
  }

  await col.items().updateOne({ _id: item._id }, { $set: { ...set, ...merged, card: cardSnapshot(card) } });
  await refreshSeriesStats(card.seriesId);
  const fresh = await col.items().findOne({ _id: item._id });
  res.json(fresh);
}));

/** Incrémente (ou décrémente) le nombre d'exemplaires. */
router.post('/cards/:cardId/increment', asyncRoute(async (req, res) => {
  const card = await loadCard(req.params.cardId);
  const delta = Number(req.body?.delta ?? 1) || 1;
  const item = await col.items().findOne({ cardId: card._id });

  if (delta > 0) {
    await addCopies(card, delta, { acquiredAt: req.body?.acquiredAt, note: req.body?.note ?? null });
  } else if (item) {
    const copies = (item.copies ?? []).slice().sort((a, b) => a.acquiredAt - b.acquiredAt);
    const result = await persist({ ...item, copies: copies.slice(0, Math.max(0, copies.length + delta)) });
    if (!result) {
      await refreshSeriesStats(card.seriesId);
      return res.json({ removed: true, cardId: card._id, quantity: 0 });
    }
  } else {
    throw new HttpError(400, 'Carte absente de la collection');
  }

  await refreshSeriesStats(card.seriesId);
  const fresh = await col.items().findOne({ cardId: card._id });
  res.json(fresh ?? { removed: true, cardId: card._id, quantity: 0 });
}));

router.delete('/cards/:cardId', asyncRoute(async (req, res) => {
  const card = await loadCard(req.params.cardId);
  const { deletedCount } = await col.items().deleteOne({ cardId: card._id });
  await refreshSeriesStats(card.seriesId);
  res.json({ removed: deletedCount > 0 });
}));

/* ------------------------------------------------------- exemplaires */

router.patch('/cards/:cardId/copies/:copyId', asyncRoute(async (req, res) => {
  const card = await loadCard(req.params.cardId);
  const copyId = oid(req.params.copyId, 'exemplaire');
  const item = await col.items().findOne({ cardId: card._id });
  if (!item) throw new HttpError(404, 'Carte absente de la collection');

  const copies = (item.copies ?? []).map((c) => (String(c._id) === String(copyId)
    ? {
      ...c,
      acquiredAt: req.body.acquiredAt !== undefined ? toDate(req.body.acquiredAt) : c.acquiredAt,
      note: req.body.note !== undefined ? (req.body.note ?? null) : c.note,
      condition: req.body.condition !== undefined ? (req.body.condition ?? null) : (c.condition ?? null),
      version: req.body.version !== undefined ? (req.body.version ?? null) : (c.version ?? null),
    }
    : c));

  await persist({ ...item, copies });
  await refreshSeriesStats(card.seriesId);
  res.json(await col.items().findOne({ cardId: card._id }));
}));

router.delete('/cards/:cardId/copies/:copyId', asyncRoute(async (req, res) => {
  const card = await loadCard(req.params.cardId);
  const copyId = oid(req.params.copyId, 'exemplaire');
  const item = await col.items().findOne({ cardId: card._id });
  if (!item) throw new HttpError(404, 'Carte absente de la collection');

  const copies = (item.copies ?? []).filter((c) => String(c._id) !== String(copyId));
  const saved = await persist({ ...item, copies });
  await refreshSeriesStats(card.seriesId);
  res.json(saved ?? { removed: true, cardId: card._id, quantity: 0 });
}));

export default router;
