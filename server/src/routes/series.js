import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { ObjectId } from 'mongodb';
import { config } from '../config.js';
import { col } from '../db.js';
import {
  BINDER_THEMES, HttpError, MAX_LEVELS, asyncRoute, boosterOf, parseBooster, parseCovers, clampInt, escapeRegex, marketPrice, normalize, oid,
  pageMeta, pagination, parseCardRef, parseLevel,
} from '../lib.js';
import { levelFields, ownershipFields, ownershipFilters, sortStage } from '../query.js';
import { importSeries } from '../import.js';
import {
  STORAGE_DIR, absoluteImagePath, decodeBase64Image, imageBaseDirFor, seriesBackImage, writeSeriesImage,
} from '../images.js';
import {
  attachCategories, loadOwnSeries, loadVisibleSeries, mergeUserState, userStateOf,
  visibleCardsFilter, visibleSeriesFilter, withUserState,
} from '../access.js';
import {
  USER_SERIES_DEFAULTS, refreshSeriesCatalog, refreshUserSeriesStats, seriesMirror,
} from '../user-stats.js';
import { actorOf } from '../audit.js';
import { assertBinderRoom, binderLimitMessage, binderLimits, binderRoom } from '../binder-quota.js';
import { cardIdentifier } from '../identifiers.js';
import { invalidateStats } from '../cache.js';
import { signedImage } from '../media-links.js';
import { assertGoalsMatch, goalCardsMatch, goalStages, heldVersions, parseGoalKey, parseGoals } from '../goals.js';

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 300 * 1024 * 1024, files: 2 },
});

/** Jointure « ce que ce collectionneur possède de cette carte ». */
const itemLookup = (userId, project) => ({
  $lookup: {
    from: 'items',
    localField: '_id',
    foreignField: 'cardId',
    as: 'item',
    pipeline: [{ $match: { userId } }, { $project: project }],
  },
});

/** Écrit un réglage de série propre au collectionneur (suivi, surnom, niveaux…). */
async function setUserState(userId, series, set) {
  const now = new Date();
  const fields = Object.keys(set);
  const defaults = Object.fromEntries(
    Object.entries(USER_SERIES_DEFAULTS).filter(([k]) => !fields.includes(k)),
  );
  return col.userSeries().findOneAndUpdate(
    { userId, seriesId: series._id },
    {
      $set: { ...set, ...seriesMirror(series), updatedAt: now },
      $setOnInsert: { ...defaults, createdAt: now },
    },
    { upsert: true, returnDocument: 'after' },
  );
}

/* ------------------------------------------------------------------ liste */

const STATE_SORTS = {
  name: { name: 1 },
  set: { setNumber: 1 },
  tracked: { name: 1 },
  completion: { 'stats.completion': -1, name: 1 },
  value: { 'stats.valueEur': -1, name: 1 },
  owned: { 'stats.ownedQty': -1, name: 1 },
  recent: { updatedAt: -1 },
};
const SERIES_SORTS = {
  name: { name: 1 },
  set: { setNumber: 1 },
  release: { releaseDate: -1, name: 1 },
};
const STAT_SORTS = ['completion', 'value', 'owned', 'recent'];

/**
 * Liste des séries visibles du collectionneur, dans la catégorie active.
 *
 * Deux sources, selon la question posée :
 *
 * - « mes séries » (suivies, commencées, complètes) se lisent dans
 *   `userSeries`, qui recopie nom, code et compteurs : un seul index ;
 * - le catalogue se lit dans `series`. Pour les tris qui dépendent du
 *   collectionneur (suivies d'abord, progression, valeur), ses séries
 *   viennent en tête, puis le reste du catalogue par nom.
 */
router.get('/', asyncRoute(async (req, res) => {
  const { userId, categoryId } = req.scope;
  const q = req.query;
  const page = pagination(q, { defaultLimit: 24 });
  const rx = q.q ? new RegExp(escapeRegex(String(q.q)), 'i') : null;
  const language = q.language ? String(q.language).toUpperCase() : null;

  const seriesFilter = { ...visibleSeriesFilter(userId) };
  if (categoryId) seriesFilter.categoryId = categoryId;
  if (language) seriesFilter.language = language;
  if (rx) seriesFilter.$and = [{ $or: [{ name: rx }, { setNumber: rx }, { code: rx }] }];

  const stateFilter = { userId };
  if (categoryId) stateFilter.categoryId = categoryId;
  if (language) stateFilter.language = language;
  if (rx) stateFilter.$or = [{ name: rx }, { setNumber: rx }, { code: rx }, { alias: rx }];

  let docs;
  let total;
  const stateOnly = q.tracked === 'true' || q.status === 'started' || q.status === 'complete';

  if (stateOnly) {
    if (q.tracked === 'true') stateFilter.tracked = true;
    if (q.starred === 'true') stateFilter['starred.0'] = { $exists: true };
    if (q.status === 'started') {
      stateFilter['stats.ownedDistinct'] = { $gt: 0 };
      stateFilter['stats.missing'] = { $gt: 0 };
    }
    if (q.status === 'complete') {
      stateFilter['stats.missing'] = 0;
      stateFilter.totalCards = { $gt: 0 };
    }
    if (q.status === 'empty') stateFilter['stats.ownedDistinct'] = { $in: [0, null] };

    const [rows, count] = await Promise.all([
      col.userSeries().find(stateFilter).sort(STATE_SORTS[q.sort] ?? { name: 1 })
        .skip(page.skip).limit(page.limit).toArray(),
      col.userSeries().countDocuments(stateFilter),
    ]);
    const found = rows.length
      ? await col.series().find({ ...seriesFilter, _id: { $in: rows.map((r) => r.seriesId) } }).toArray()
      : [];
    const byId = new Map(found.map((s) => [String(s._id), s]));
    docs = rows
      .filter((r) => byId.has(String(r.seriesId)))
      .map((r) => mergeUserState(byId.get(String(r.seriesId)), r, userId));
    total = count;
  } else {
    // Tête de liste : les séries du collectionneur, dans l'ordre demandé.
    let head = [];
    const sort = q.sort ?? 'tracked';
    if (q.status !== 'empty') {
      if (sort === 'tracked') {
        head = await col.userSeries().find({ ...stateFilter, tracked: true }, { projection: { seriesId: 1 } })
          .sort({ name: 1 }).limit(2000).toArray();
      } else if (STAT_SORTS.includes(sort)) {
        head = await col.userSeries().find({ ...stateFilter, 'stats.ownedQty': { $gt: 0 } }, { projection: { seriesId: 1 } })
          .sort(STATE_SORTS[sort]).limit(5000).toArray();
      }
    }
    const headIds = head.map((h) => h.seriesId);
    const visibleHead = headIds.length
      ? new Set((await col.series().find({ ...seriesFilter, _id: { $in: headIds } }, { projection: { _id: 1 } }).toArray()).map((s) => String(s._id)))
      : new Set();
    const ordered = headIds.filter((id) => visibleHead.has(String(id)));

    const exclude = [...ordered];
    if (q.status === 'empty') {
      exclude.push(...await col.userSeries().distinct('seriesId', { userId, 'stats.ownedDistinct': { $gt: 0 } }));
    }
    const restFilter = exclude.length ? { ...seriesFilter, _id: { $nin: exclude } } : seriesFilter;

    const fromHead = ordered.slice(page.skip, page.skip + page.limit);
    const restLimit = page.limit - fromHead.length;
    const [headDocs, restDocs, restTotal] = await Promise.all([
      fromHead.length ? col.series().find({ _id: { $in: fromHead } }).toArray() : [],
      restLimit > 0
        ? col.series().find(restFilter).sort(SERIES_SORTS[sort] ?? { name: 1 })
          .skip(Math.max(0, page.skip - ordered.length)).limit(restLimit).toArray()
        : [],
      col.series().countDocuments(restFilter),
    ]);
    const byId = new Map(headDocs.map((s) => [String(s._id), s]));
    docs = await withUserState([...fromHead.map((id) => byId.get(String(id))).filter(Boolean), ...restDocs], userId);
    total = ordered.length + restTotal;
  }

  let data = await attachCategories(docs);

  // ?withCards=N attache les N premières cartes de chaque série, pour que la
  // liste montre les séries *avec* leurs cartes et pas seulement des chiffres.
  const preview = Math.min(24, Math.max(0, Number.parseInt(q.withCards, 10) || 0));
  if (preview && data.length) data = await attachPreview(data, preview, userId);

  res.json({ data, meta: pageMeta(page, total) });
}));

/** Ajoute à chaque série un échantillon de ses cartes, état de possession inclus. */
async function attachPreview(seriesList, limit, userId) {
  const ids = seriesList.map((s) => s._id);
  const rows = await col.cards().aggregate([
    { $match: { seriesId: { $in: ids } } },
    { $sort: { seriesId: 1, index: 1 } },
    {
      $group: {
        _id: '$seriesId',
        cards: {
          $push: {
            _id: '$_id', index: '$index', number: '$number', name: '$name',
            image: '$image', remoteImage: '$remoteImage', priceEur: '$priceEur',
          },
        },
      },
    },
    { $project: { cards: { $slice: ['$cards', limit] } } },
  ], { allowDiskUse: true }).toArray();

  const byseries = new Map(rows.map((r) => [String(r._id), r.cards]));
  const cardIds = rows.flatMap((r) => r.cards.map((c) => c._id));

  const owned = cardIds.length
    ? await col.items().find({ userId, cardId: { $in: cardIds } }, { projection: { cardId: 1, quantity: 1 } }).toArray()
    : [];
  const qtyById = new Map(owned.map((o) => [String(o.cardId), o.quantity]));

  return seriesList.map((s) => ({
    ...s,
    preview: (byseries.get(String(s._id)) ?? []).map((c) => ({
      ...c,
      quantity: qtyById.get(String(c._id)) ?? 0,
    })),
  }));
}

/**
 * Recherche d'une carte dans tout ce que le collectionneur peut voir, par
 * numéro ou par nom.
 *
 * Sert à désigner une carte qu'on ne possède pas encore — celle qu'on reçoit
 * dans un échange, par exemple. Déclarée avant « /:id » pour ne pas être prise
 * pour un identifiant de série.
 */
router.get('/cards/search', asyncRoute(async (req, res) => {
  const { userId, categoryId } = req.scope;
  const term = String(req.query.q ?? '').trim();
  if (term.length < 2) return res.json({ data: [] });

  const limit = Math.max(1, Math.min(25, Number.parseInt(req.query.limit, 10) || 10));
  const rx = new RegExp(escapeRegex(term), 'i');
  const filter = {
    $and: [
      visibleCardsFilter(userId),
      { $or: [{ number: rx }, { searchName: new RegExp(escapeRegex(normalize(term)), 'i') }, { name: rx }] },
    ],
  };
  if (categoryId) filter.categoryId = categoryId;
  if (req.query.seriesId) filter.seriesId = oid(req.query.seriesId, 'série');

  const cards = await col.cards().find(filter, {
    projection: {
      name: 1, number: 1, index: 1, image: 1, remoteImage: 1, priceEur: 1,
      basePriceEur: 1, rarity: 1, seriesId: 1, setNumber: 1, seriesName: 1,
    },
  }).sort({ setNumber: 1, index: 1 }).limit(limit).toArray();

  const ids = cards.map((c) => c._id);
  const owned = ids.length
    ? await col.items().find({ userId, cardId: { $in: ids } }, { projection: { cardId: 1, quantity: 1 } }).toArray()
    : [];
  const qty = new Map(owned.map((o) => [String(o.cardId), o.quantity]));

  res.json({
    data: cards.map((c) => ({
      ...c,
      quantity: qty.get(String(c._id)) ?? 0,
      owned: (qty.get(String(c._id)) ?? 0) > 0,
      seriesName: c.seriesName ?? null,
    })),
  });
}));

/** Classeurs occupés dans « Mes séries » et limite du compte (binder-quota.js). */
router.get('/binders', asyncRoute(async (req, res) => {
  res.json(await binderLimits(req.user));
}));

/** Séries suivies, pour les sélecteurs — léger et non paginé (borné à 500). */
router.get('/tracked', asyncRoute(async (req, res) => {
  const { userId, categoryId } = req.scope;
  const filter = { userId, tracked: true };
  if (categoryId) filter.categoryId = categoryId;
  const states = await col.userSeries().find(filter).sort({ name: 1 }).limit(500).toArray();
  const series = states.length
    ? await col.series().find(
      { ...visibleSeriesFilter(userId), _id: { $in: states.map((s) => s.seriesId) } },
      {
        projection: {
          name: 1, setNumber: 1, code: 1, language: 1, totalCards: 1, logo: 1, ownerId: 1,
          categoryId: 1, catalogValueEur: 1, imageBaseDir: 1, goals: 1, goalCounts: 1,
        },
      },
    ).toArray()
    : [];
  const byId = new Map(series.map((s) => [String(s._id), s]));
  const data = states
    .filter((st) => byId.has(String(st.seriesId)))
    .map((st) => mergeUserState(byId.get(String(st.seriesId)), st, userId));
  res.json({ data });
}));

/* ----------------------------------------------------------------- import */

/** Catégorie publiée : celle demandée, sinon la catégorie active, sinon la première suivie. */
async function publishedCategory(raw, fallback) {
  const id = raw ? oid(raw, 'catégorie') : fallback;
  if (!id) throw new HttpError(400, 'Choisissez la catégorie de la série');
  const category = await col.categories().findOne({ _id: id, status: 'published' }, { projection: { _id: 1 } });
  if (!category) throw new HttpError(400, 'Catégorie inconnue');
  return category._id;
}

/** Lit le JSON d'une série : fichier envoyé, texte collé ou corps JSON. */
export function readSeriesPayload(req) {
  const jsonFile = req.files?.json?.[0];
  if (jsonFile) {
    try {
      return JSON.parse(jsonFile.buffer.toString('utf8'));
    } catch (err) {
      throw new HttpError(400, `Fichier JSON illisible : ${err.message}`);
    }
  }
  if (typeof req.body?.json === 'string' && req.body.json.trim()) {
    try {
      return JSON.parse(req.body.json);
    } catch (err) {
      throw new HttpError(400, `JSON illisible : ${err.message}`);
    }
  }
  if (req.body && (req.body.series || req.body.cards)) return req.body;
  throw new HttpError(400, 'Aucun JSON fourni');
}

/**
 * Import d'une série **privée** : elle n'est visible que de celui qui
 * l'importe. Le catalogue partagé, lui, se prépare dans l'administration.
 */
router.post(
  '/import',
  upload.fields([{ name: 'json', maxCount: 1 }, { name: 'images', maxCount: 1 }]),
  asyncRoute(async (req, res) => {
    const payload = readSeriesPayload(req);
    const mode = req.body?.mode === 'replace' ? 'replace' : 'merge';
    const categoryId = await publishedCategory(req.body?.categoryId, req.scope.categoryId ?? req.user.categoryIds?.[0]);
    const zip = req.files?.images?.[0]?.buffer ?? null;

    const result = await importSeries(payload, zip, mode, {
      ownerId: req.user._id,
      categoryId,
      actor: req.user,
      status: 'published',
    });
    // Importée, elle est suivie si un classeur reste libre ; sinon elle attend dans le catalogue.
    const room = await binderRoom(req.user, result.series._id, { tracked: true });
    if (room.ok) await setUserState(req.user._id, result.series, { tracked: true, trackedAt: new Date() });
    await refreshUserSeriesStats(req.user._id, result.seriesId);
    res.status(201).json({ ...result, private: true, tracked: room.ok, ...(room.ok ? {} : { warning: binderLimitMessage(room) }) });
  }),
);

/* ------------------------------------------------------------- une série */

router.get('/:id', asyncRoute(async (req, res) => {
  const series = await loadVisibleSeries(req.params.id, req.user);
  const state = await userStateOf(req.user._id, series._id);
  const rarities = await col.cards().distinct('rarity', { seriesId: series._id });
  const [withCategory] = await attachCategories([mergeUserState(series, state, req.user._id)]);
  res.json({ ...withCategory, rarities: rarities.filter(Boolean).sort() });
}));

/**
 * Une série entière, en une requête : sa fiche, l'état du collectionneur et
 * toutes ses cartes, avec ce qu'il en possède. C'est ce que l'application
 * mobile charge pour afficher l'accueil, le classeur et les cartes d'une
 * série sans rien redemander ; les champs sont réduits au nécessaire.
 */
const DECK_MAX = 3000;

/** { Standard: 2, Reverse: 1 } */
function countPrintings(copies, versions) {
  const out = {};
  for (const c of copies ?? []) {
    const [v] = heldVersions([c], versions);
    if (v) out[v] = (out[v] ?? 0) + 1;
  }
  return out;
}

router.get('/:id/deck', asyncRoute(async (req, res) => {
  const userId = req.user._id;
  const series = await loadVisibleSeries(req.params.id, req.user);
  const merged = mergeUserState(series, await userStateOf(userId, series._id), userId);

  const rows = await col.cards().aggregate([
    { $match: { seriesId: series._id } },
    { $sort: { index: 1, _id: 1 } },
    { $limit: DECK_MAX + 1 },
    itemLookup(userId, { quantity: 1, favoriteIds: 1, firstAcquiredAt: 1, lastAcquiredAt: 1, 'copies.version': 1 }),
    {
      $project: {
        index: 1, number: 1, name: 1, rarity: 1, illustrator: 1, priceEur: 1, image: 1, identifier: 1, versions: 1, goals: 1,
        item: { $first: '$item' },
      },
    },
  ]).toArray();

  const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null);
  const cards = rows.slice(0, DECK_MAX).map((c) => ({
    id: c._id,
    index: c.index,
    number: c.number ?? String(c.index),
    identifier: c.identifier ?? cardIdentifier(series, c.number),
    name: c.name,
    rarity: c.rarity ?? null,
    illustrator: c.illustrator ?? null,
    price: c.priceEur ?? 0,
    image: signedImage(c.image, series),
    qty: c.item?.quantity ?? 0,
    // Tirages : ceux qui existent, combien d'exemplaires de chacun, et les objectifs qui les demandent.
    versions: c.versions ?? [],
    held: countPrintings(c.item?.copies, c.versions),
    goals: c.goals ?? [],
    favorites: (c.item?.favoriteIds ?? []).map(String),
    firstAt: day(c.item?.firstAcquiredAt),
    lastAt: day(c.item?.lastAcquiredAt),
  }));

  const stats = merged.stats ?? {};
  res.json({
    series: {
      id: series._id,
      name: series.name,
      code: series.code ?? series.setNumber,
      setNumber: series.setNumber,
      language: series.language ?? null,
      printedTotal: series.printedTotal ?? null,
      categoryId: series.categoryId ?? null,
      alias: merged.alias,
      theme: merged.theme,
      runs: merged.runs,
      runLabels: merged.runLabels,
      covers: merged.covers,
      booster: boosterOf(series),
      tracked: merged.tracked,
      custom: merged.custom,
      binder: merged.binder,
      accueil: merged.accueil,
      goals: merged.goals,
      goal: merged.goal,
      // Le dos que montre une pochette transparente (section 9), si la série en fournit un.
      dos: (() => { const d = seriesBackImage(series); return d ? signedImage(d.slice(1), series) : null; })(),
      total: series.totalCards ?? cards.length,
      owned: stats.ownedDistinct ?? 0,
      ownedQty: stats.ownedQty ?? 0,
      valueEur: stats.valueEur ?? 0,
      levels: stats.levels ?? [],
    },
    cards,
    truncated: rows.length > DECK_MAX,
  });
}));

/** Couleur de catalogue : une clé connue, ou null pour revenir à la couleur par défaut. */
function parseTheme(raw) {
  if (raw === null || raw === '') return null;
  const key = String(raw).trim();
  if (!BINDER_THEMES.includes(key)) {
    throw new HttpError(400, `Couleur de catalogue inconnue « ${key.slice(0, 30)} »`);
  }
  return key;
}

/**
 * Réglages d'une série.
 *
 * Le vrai nom (`name`) vient du catalogue : il reste affiché partout et n'est
 * modifiable que sur une série privée, créée par le collectionneur. Ce que
 * chacun peut toujours changer, **pour lui seul**, c'est le suivi, le surnom
 * (`alias`), le nombre de fois, le nom de chaque niveau, le classeur et la
 * couleur : ils vivent dans `userSeries`.
 */
router.patch('/:id', asyncRoute(async (req, res) => {
  const series = await loadVisibleSeries(req.params.id, req.user);
  const userId = req.user._id;
  const set = {};

  if (req.body.tracked !== undefined) {
    set.tracked = Boolean(req.body.tracked);
    set.trackedAt = set.tracked ? new Date() : null;
  }
  if (typeof req.body.notes === 'string') set.notes = req.body.notes.slice(0, 2000);

  // Le nom officiel n'est renommable que sur une série que vous avez créée.
  if (typeof req.body.name === 'string' && req.body.name.trim()) {
    if (String(series.ownerId ?? '') !== String(userId)) {
      throw new HttpError(400, 'Le nom officiel d\'une série du catalogue n\'est pas modifiable — utilisez le surnom');
    }
    const name = req.body.name.trim().slice(0, 120);
    await col.series().updateOne({ _id: series._id }, { $set: { name, updatedAt: new Date(), updatedBy: actorOf(req.user) } });
    await col.cards().updateMany({ seriesId: series._id }, { $set: { seriesName: name } });
    await col.items().updateMany({ userId, seriesId: series._id }, { $set: { 'card.seriesName': name } });
    series.name = name;
  }

  if (req.body.alias !== undefined) {
    const alias = String(req.body.alias ?? '').trim().slice(0, 80);
    set.alias = alias || null;
  }

  if (req.body.runs !== undefined) {
    const runs = Number.parseInt(req.body.runs, 10);
    if (!Number.isInteger(runs) || runs < 1 || runs > MAX_LEVELS) {
      throw new HttpError(400, `Le nombre de fois doit être un entier entre 1 et ${MAX_LEVELS}`);
    }
    set.runs = runs;
  }
  // Suivre une série, ou la faire une fois de plus, prend un classeur : avant toute écriture.
  if (set.tracked !== undefined || set.runs !== undefined) {
    await assertBinderRoom(req.user, series._id, { tracked: set.tracked, runs: set.runs });
  }

  if (req.body.runLabels !== undefined) {
    const raw = req.body.runLabels;
    if (raw === null) {
      set.runLabels = {};
    } else if (typeof raw !== 'object' || Array.isArray(raw)) {
      throw new HttpError(400, '« runLabels » doit être un objet { niveau: nom }');
    } else {
      const labels = {};
      for (const [key, value] of Object.entries(raw)) {
        const level = Number.parseInt(key, 10);
        if (!Number.isInteger(level) || level < 1 || level > MAX_LEVELS) continue;
        const label = String(value ?? '').trim().slice(0, 80);
        if (label) labels[level] = label;
      }
      set.runLabels = labels;
    }
  }

  if (req.body.binder !== undefined) set.binder = normalizeBinder(req.body.binder);
  // Le classeur qu'on retrouve à l'accueil du mobile : un seul par collection (catégorie),
  // à son niveau (le classeur 2 d'une série faite deux fois). null le retire.
  if (req.body.accueil !== undefined) {
    if (req.body.accueil === null || req.body.accueil === false) set.accueil = null;
    else {
      const level = Number.parseInt(req.body.accueil, 10);
      if (!Number.isInteger(level) || level < 1 || level > MAX_LEVELS) {
        throw new HttpError(400, `Le classeur d'accueil doit être un entier entre 1 et ${MAX_LEVELS}`);
      }
      const before = await userStateOf(userId, series._id);
      if (!(set.tracked ?? before?.tracked)) throw new HttpError(400, 'Suivez d\'abord la série : seul un classeur de « Mes séries » peut être celui de l\'accueil');
      set.accueil = level;
    }
  }
  // Classeurs favoris : la liste entière des niveaux marqués, pour qu'un envoi répété ne change rien.
  if (req.body.starred !== undefined) {
    const levels = req.body.starred ?? [];
    if (!Array.isArray(levels) || levels.some((n) => !Number.isInteger(n) || n < 1 || n > MAX_LEVELS)) {
      throw new HttpError(400, `Les classeurs favoris sont une liste d'entiers entre 1 et ${MAX_LEVELS}`);
    }
    set.starred = [...new Set(levels)].sort((a, b) => a - b);
  }
  if (req.body.theme !== undefined) set.theme = parseTheme(req.body.theme);
  if (req.body.covers !== undefined) {
    const covers = parseCovers(req.body.covers);
    // La couleur du classeur 1 est celle de la série partout : elle reste dans `theme`.
    if (covers[1]?.theme !== undefined) {
      set.theme = covers[1].theme;
      delete covers[1].theme;
      if (!Object.keys(covers[1]).length) delete covers[1];
    }
    set.covers = covers;
  }

  // Le booster et les objectifs appartiennent à la série : l'administration les
  // règle au catalogue, le propriétaire sur sa série privée.
  if (req.body.goals !== undefined) {
    if (String(series.ownerId ?? '') !== String(userId)) {
      throw new HttpError(400, 'Les objectifs d\'une série du catalogue se règlent dans l\'administration');
    }
    const goals = parseGoals(req.body.goals);
    assertGoalsMatch(goals, await col.cards().find({ seriesId: series._id }, { projection: { index: 1, versions: 1 } }).toArray());
    await col.series().updateOne({ _id: series._id }, { $set: { goals, updatedAt: new Date(), updatedBy: actorOf(req.user) } });
    await refreshSeriesCatalog(series._id);
    Object.assign(series, await col.series().findOne({ _id: series._id }, { projection: { goals: 1, goalCounts: 1 } }));
  }
  if (req.body.booster !== undefined) {
    if (String(series.ownerId ?? '') !== String(userId)) {
      throw new HttpError(400, 'Le booster d\'une série du catalogue se règle dans l\'administration');
    }
    const booster = parseBooster(req.body.booster);
    await col.series().updateOne({ _id: series._id }, { $set: { booster, updatedAt: new Date(), updatedBy: actorOf(req.user) } });
    series.booster = booster;
  }

  // L'objectif poursuivi : ce que montrent le classeur, le pourcentage et les manquantes. null : toute la série.
  if (req.body.goal !== undefined) set.goal = parseGoalKey(req.body.goal, series);

  const state = await setUserState(userId, series, set);
  if (set.accueil) {
    await col.userSeries().updateMany(
      { userId, categoryId: series.categoryId ?? null, seriesId: { $ne: series._id }, accueil: { $gte: 1 } },
      { $set: { accueil: null, updatedAt: new Date() } },
    );
  }
  // Une série qu'on ne suit plus ne peut pas rester à l'accueil.
  if (set.tracked === false && state.accueil) await col.userSeries().updateOne({ _id: state._id }, { $set: { accueil: null } });
  if (!state.stats) await refreshUserSeriesStats(userId, series._id);
  invalidateStats(userId);
  const fresh = await userStateOf(userId, series._id);
  const [out] = await attachCategories([mergeUserState(series, fresh, userId)]);
  res.json(out);
}));

/* ------------------------------------------------------- séries privées */

/**
 * Crée une série privée vide, à remplir de cartes libres. Son nom est libre —
 * c'est vous qui le définissez, et lui seul est renommable. Elle n'est visible
 * que de vous.
 */
router.post('/custom', asyncRoute(async (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  if (!name) throw new HttpError(400, 'Donnez un nom à votre série');
  const ownerId = req.user._id;
  const categoryId = await publishedCategory(req.body?.categoryId, req.scope.categoryId ?? req.user.categoryIds?.[0]);

  if (await col.series().countDocuments({ ownerId }) >= config.maxPrivateSeries()) {
    throw new HttpError(409, `Limite de ${config.maxPrivateSeries()} séries privées atteinte`);
  }

  const language = String(req.body?.language ?? 'FR').toUpperCase().slice(0, 5);
  let setNumber = String(req.body?.setNumber ?? '').trim().toUpperCase();

  if (setNumber && !/^[A-Za-z0-9_-]{1,16}$/.test(setNumber)) {
    throw new HttpError(400, 'Le code de série doit être court et alphanumérique (ex. « PERSO1 »)');
  }
  const key = { ownerId, categoryId, language };
  if (!setNumber) {
    const used = new Set(await col.series().distinct('setNumber', { ...key, setNumber: /^PERSO\d+$/ }));
    for (let i = 1; i <= 999; i += 1) {
      if (!used.has(`PERSO${i}`)) { setNumber = `PERSO${i}`; break; }
    }
  }
  if (!setNumber) throw new HttpError(409, 'Trop de séries personnelles — donnez un code explicite');
  if (await col.series().findOne({ ...key, setNumber }, { projection: { _id: 1 } })) {
    throw new HttpError(409, `Le code « ${setNumber} » est déjà utilisé`);
  }

  const now = new Date();
  const _id = new ObjectId();
  const signature = actorOf(req.user);
  const doc = {
    _id,
    ...key,
    setNumber,
    code: setNumber,
    name: name.slice(0, 120),
    status: 'published',
    printedTotal: 0,
    totalCards: 0,
    catalogValueEur: 0,
    releaseDate: null,
    logo: null,
    imageBaseDir: imageBaseDirFor({ ownerId, seriesId: _id }),
    priceSource: null,
    pricesUpdatedAt: null,
    source: 'Création personnelle',
    notes: String(req.body?.notes ?? '').slice(0, 2000) || null,
    createdAt: now,
    updatedAt: now,
    createdBy: signature,
    updatedBy: signature,
    publishedAt: now,
    publishedBy: signature,
  };

  const theme = req.body?.theme !== undefined ? parseTheme(req.body.theme) : null;
  // Une série personnelle sert d'abord à ranger une carte : sans classeur libre,
  // elle est créée quand même, mais pas suivie.
  const room = await binderRoom(req.user, _id, { tracked: true });
  await col.series().insertOne(doc);
  const state = await setUserState(ownerId, doc, {
    tracked: room.ok,
    trackedAt: room.ok ? now : null,
    theme,
  });
  await refreshUserSeriesStats(ownerId, _id);
  res.status(201).json({ ...mergeUserState(doc, state, ownerId), ...(room.ok ? {} : { warning: binderLimitMessage(room) }) });
}));

/**
 * Ajoute une carte libre à une série privée. Le numéro est attribué à la
 * suite si vous n'en donnez pas.
 */
router.post('/:id/cards', asyncRoute(async (req, res) => {
  const series = await loadOwnSeries(req.params.id, req.user);
  const seriesId = series._id;

  const name = String(req.body?.name ?? '').trim();
  if (!name) throw new HttpError(400, 'Donnez un nom à la carte');

  const last = await col.cards().find({ seriesId }).project({ index: 1 }).sort({ index: -1 }).limit(1).toArray();
  let index = Number.parseInt(req.body?.index, 10);
  if (!Number.isInteger(index) || index <= 0) index = (last[0]?.index ?? 0) + 1;

  const clash = await col.cards().findOne({ seriesId, index }, { projection: { _id: 1 } });
  if (clash) throw new HttpError(409, `La carte n° ${index} existe déjà dans cette série`);

  const price = req.body?.priceEur;
  const basePriceEur = price === null || price === undefined || price === '' ? null : Number(price);
  if (basePriceEur !== null && (!Number.isFinite(basePriceEur) || basePriceEur < 0)) {
    throw new HttpError(400, '« priceEur » doit être un nombre positif');
  }
  const now = new Date();
  const signature = actorOf(req.user);

  let image = null;
  if (req.body?.imageBase64) {
    const { buf, ext } = decodeBase64Image(req.body.imageBase64, 'Visuel');
    image = await writeSeriesImage(series, String(index).padStart(3, '0'), buf, ext);
  }

  const doc = {
    seriesId,
    categoryId: series.categoryId,
    ownerId: series.ownerId,
    published: true,
    setNumber: series.setNumber,
    seriesCode: series.code,
    seriesName: series.name,
    language: series.language,
    index,
    number: String(req.body?.number ?? '').trim().slice(0, 40) || `${String(index).padStart(3, '0')}/${series.setNumber}`,
    name: name.slice(0, 160),
    searchName: normalize(name),
    rarity: String(req.body?.rarity ?? '').trim().slice(0, 60) || null,
    illustrator: String(req.body?.illustrator ?? '').trim().slice(0, 80) || null,
    basePriceEur,
    priceEur: marketPrice(basePriceEur),
    currency: 'EUR',
    versions: Array.isArray(req.body?.versions) ? req.body.versions.map(String).slice(0, 20) : [],
    image,
    remoteImage: null,
    sourceUrl: null,
    sourceId: null,
    extra: null,
    createdAt: now,
    updatedAt: now,
    createdBy: signature,
    updatedBy: signature,
  };

  const { insertedId } = await col.cards().insertOne(doc);
  const totalCards = await col.cards().countDocuments({ seriesId });
  await col.series().updateOne({ _id: seriesId }, { $set: { printedTotal: totalCards, updatedAt: now } });
  await refreshSeriesCatalog(seriesId);
  const state = await userStateOf(req.user._id, seriesId);

  res.status(201).json({ card: { ...doc, _id: insertedId }, totalCards, stats: state?.stats ?? null });
}));

/**
 * Supprime une série privée, ses cartes, et ce que vous en possédiez. Les
 * séries du catalogue ne se suppriment pas ici : on cesse de les suivre.
 */
router.delete('/:id', asyncRoute(async (req, res) => {
  const series = await loadOwnSeries(req.params.id, req.user);
  const _id = series._id;

  await col.items().deleteMany({ userId: req.user._id, seriesId: _id });
  await col.cards().deleteMany({ seriesId: _id });
  await col.userSeries().deleteMany({ seriesId: _id });
  await col.series().deleteOne({ _id, ownerId: req.user._id });

  const dir = absoluteImagePath(`${series.imageBaseDir}/x`);
  if (dir && dir.startsWith(STORAGE_DIR + path.sep)) {
    await rm(path.dirname(dir), { recursive: true, force: true });
  }
  invalidateStats(req.user._id);
  res.json({ deleted: true, series: series.name });
}));

/* ------------------------------------------------- cartes d'une série */

router.get('/:id/cards', asyncRoute(async (req, res) => {
  const series = await loadVisibleSeries(req.params.id, req.user, { projection: { _id: 1, ownerId: 1, status: 1, goals: 1 } });
  const seriesId = series._id;
  const page = pagination(req.query);
  const level = parseLevel(req.query.level);
  const goal = parseGoalKey(req.query.goal, series);
  const { stages, filter } = ownershipFilters(req.query, { level, goal });
  const { sort, key, dir } = sortStage(req.query);

  const pipeline = [
    { $match: { seriesId, ...goalCardsMatch(goal) } },
    itemLookup(req.user._id, { quantity: 1, tags: 1, favoriteIds: 1, copies: 1, firstAcquiredAt: 1, lastAcquiredAt: 1, note: 1 }),
    { $addFields: { item: { $first: '$item' } } },
    { $addFields: ownershipFields },
    { $addFields: levelFields(level) },
    ...goalStages(goal, level),
    ...stages,
    { $project: { item: 0, illustratorSearch: 0, goalVersions: 0, goalHeld: 0 } },
    {
      $facet: {
        data: [{ $sort: sort }, { $skip: page.skip }, { $limit: page.limit }],
        total: [{ $count: 'n' }],
        value: [{ $group: { _id: null, v: { $sum: { $multiply: [{ $ifNull: ['$priceEur', 0] }, { $max: ['$quantity', 1] }] } } } }],
      },
    },
  ];

  const [result] = await col.cards().aggregate(pipeline, { allowDiskUse: true }).toArray();
  const total = result?.total?.[0]?.n ?? 0;

  res.json({
    data: result?.data ?? [],
    meta: { ...pageMeta(page, total), filter, sort: key, dir, level, goal },
    selectionValueEur: Math.round((result?.value?.[0]?.v ?? 0) * 100) / 100,
  });
}));

/**
 * Compteurs d'une série : un par onglet de filtre, plus les mesures de
 * possession. `duplicates` compte des cartes (ce que la liste affiche) ;
 * `duplicatedCopies` compte leurs exemplaires (ce que les totaux affichent).
 *
 * Avec `goal`, tout porte sur les cartes de l'objectif, et `missing` compte ce
 * que montre l'onglet « Manquantes » : les cartes absentes **et** celles dont
 * il manque un tirage (`incomplete`, déjà comptées dans `owned`).
 */
router.get('/:id/counts', asyncRoute(async (req, res) => {
  const series = await loadVisibleSeries(req.params.id, req.user, { projection: { _id: 1, ownerId: 1, status: 1, goals: 1 } });
  const seriesId = series._id;
  const level = parseLevel(req.query.level);
  const goal = parseGoalKey(req.query.goal, series);

  const [row] = await col.cards().aggregate([
    { $match: { seriesId, ...goalCardsMatch(goal) } },
    itemLookup(req.user._id, { quantity: 1, tags: 1, favoriteIds: 1, 'copies.version': 1 }),
    { $addFields: { item: { $first: '$item' } } },
    { $addFields: ownershipFields },
    // Exemplaires restants à partir du niveau demandé : au niveau 2, une carte
    // détenue 2 fois en garnit l'emplacement, une carte détenue 1 fois non.
    { $addFields: levelFields(level) },
    ...goalStages(goal, level),
    {
      $group: {
        _id: null,
        all: { $sum: 1 },
        owned: { $sum: { $cond: [{ $gt: ['$levelQty', 0] }, 1, 0] } },
        missing: { $sum: { $cond: [goal ? { $lt: ['$goalHave', '$goalNeed'] } : { $lte: ['$levelQty', 0] }, 1, 0] } },
        ...(goal ? {
          incomplete: { $sum: { $cond: [{ $and: [{ $gt: ['$goalHave', 0] }, { $lt: ['$goalHave', '$goalNeed'] }] }, 1, 0] } },
          goalOwned: { $sum: '$goalHave' },
          goalTotal: { $sum: '$goalNeed' },
        } : {}),
        duplicates: { $sum: { $cond: [{ $gt: ['$levelQty', 1] }, 1, 0] } },
        singles: { $sum: { $cond: [{ $eq: ['$levelQty', 1] }, 1, 0] } },
        copies: { $sum: '$levelQty' },
        duplicatedCopies: { $sum: { $cond: [{ $gt: ['$levelQty', 1] }, '$levelQty', 0] } },
        favorites: { $sum: { $cond: [{ $gt: [{ $size: '$favoriteIds' }, 0] }, 1, 0] } },
        tagged: { $sum: { $cond: [{ $gt: [{ $size: '$tags' }, 0] }, 1, 0] } },
      },
    },
  ]).toArray();

  res.json({
    ...(row ?? {
      all: 0, owned: 0, missing: 0, duplicates: 0, singles: 0,
      copies: 0, duplicatedCopies: 0, favorites: 0, tagged: 0,
    }),
    level,
    goal,
  });
}));

router.post('/:id/refresh-stats', asyncRoute(async (req, res) => {
  const series = await loadVisibleSeries(req.params.id, req.user, { projection: { _id: 1, ownerId: 1, status: 1 } });
  const stats = await refreshUserSeriesStats(req.user._id, series._id);
  res.json(stats ?? mergeUserState(series, null, req.user._id).stats);
}));

/* ---------------------------------------------------------------- classeur */

/** Format de classeur : grille par page, simple ou double page, transparence. */
function normalizeBinder(raw) {
  const flag = raw?.transparent;
  return {
    rows: clampInt(raw?.rows, 1, 6, 3),
    cols: clampInt(raw?.cols, 1, 6, 3),
    spread: Number.parseInt(raw?.spread, 10) === 2 ? 2 : 1,
    transparent: flag === true || flag === 'true' || flag === 1 || flag === '1',
  };
}

/**
 * Ce qu'une pochette vide laisse voir, dans un classeur transparent.
 *
 * Une pochette a **deux faces** : la page 1 et la page 2 sont les deux côtés
 * de la même feuille. En 3 × 3, la pochette 1 de la page 1 est la pochette 3
 * de la page 2 — mêmes rangées, **colonnes inversées**, puisqu'on la regarde
 * par l'autre côté.
 *
 * D'où le sens du regard, donné par la parité de la page :
 *
 * - page **impaire** (celle de droite, non retournée) — on regarde vers les
 *   pages suivantes : P+1, P+2, P+3…
 * - page **paire** (celle de gauche, déjà retournée) — on regarde vers les
 *   précédentes : P−1, P−2, P−3…
 *
 * À chaque feuille traversée, deux choses changent :
 *
 * 1. les **colonnes s'inversent** une fois sur deux (profondeur impaire) ;
 * 2. la **face** alterne — profondeur impaire : c'est le **dos** de la carte
 *    (on voit la pochette d'en face par l'arrière) ; paire : son **recto**.
 *
 * On s'arrête à la première pochette garnie. Si on sort du classeur sans rien
 * trouver, la pochette reste noire.
 */
function seeThroughPosition(page, slot, { rows, cols }, isOwnedAt, limit, pages) {
  const pageSize = rows * cols;
  const row = Math.floor(slot / cols);
  const col = slot % cols;
  const dir = page % 2 === 1 ? 1 : -1;

  for (let depth = 1; depth <= pages; depth += 1) {
    const target = page + dir * depth;
    if (target < 1 || target > pages) break;
    const mirrored = depth % 2 === 1 ? cols - 1 - col : col;
    const pos = (target - 1) * pageSize + row * cols + mirrored;
    if (pos >= 0 && pos < limit && isOwnedAt(pos)) return { pos, depth, page: target };
  }
  return null;
}

/**
 * Pages visibles d'un seul coup d'œil, comme dans un vrai classeur ouvert.
 *
 * En double page, la page 1 est seule à droite — à sa gauche, le carton de
 * couverture. Ensuite les pages se font face deux par deux (2-3, 4-5, …). Si la
 * dernière page tombe à gauche, c'est le carton du dos qui occupe la droite.
 */
function sheetFor(page, pages, spread) {
  if (spread !== 2) return { anchor: page, slots: [{ page }] };
  if (page <= 1) return { anchor: 1, slots: [{ cover: 'left' }, { page: 1 }] };
  const left = page % 2 === 0 ? page : page - 1;
  const right = left + 1;
  return {
    anchor: left,
    slots: [{ page: left }, right <= pages ? { page: right } : { cover: 'right' }],
  };
}

/**
 * Une série présentée comme un classeur.
 *
 * Paramètres : `goal` (l'objectif dont on range les cartes : le classeur d'un
 * set principal n'a que ses pochettes ; par défaut celui que le collectionneur
 * poursuit, `all` pour toute la série), `rows`/`cols` (format des pochettes),
 * `spread` (1 ou 2 pages),
 * `page` (page exacte), `level` (quelle fois on fait la série), `find` (aller à
 * la page contenant une carte) et `seek=missing|owned` + `from` + `dir`
 * (sauter à la prochaine carte manquante ou possédée).
 */
router.get('/:id/binder', asyncRoute(async (req, res) => {
  const userId = req.user._id;
  const seen = await loadVisibleSeries(req.params.id, req.user, {
    projection: { name: 1, setNumber: 1, language: 1, totalCards: 1, catalogValueEur: 1, ownerId: 1, status: 1, imageBaseDir: 1, goals: 1, goalCounts: 1 },
  });
  const series = mergeUserState(seen, await userStateOf(userId, seen._id), userId);
  const seriesId = series._id;

  const layout = normalizeBinder({
    rows: req.query.rows ?? series.binder?.rows,
    cols: req.query.cols ?? series.binder?.cols,
    spread: req.query.spread ?? series.binder?.spread,
    transparent: req.query.transparent ?? series.binder?.transparent,
  });
  const pageSize = layout.rows * layout.cols;
  const level = parseLevel(req.query.level);
  const goal = req.query.goal === undefined ? series.goal : parseGoalKey(req.query.goal, series);

  // L'ordre d'un classeur est celui des numéros : on garde la liste des
  // positions pour pouvoir dire sur quelle page tombe telle carte.
  const positions = await col.cards()
    .find({ seriesId, ...goalCardsMatch(goal) })
    .project({ index: 1, number: 1 })
    .sort({ index: 1 })
    .limit(20000)
    .toArray();

  const total = positions.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));

  let page = clampInt(req.query.page, 1, pages, 1);
  let found = null;
  let notice = null;

  const describe = (pos) => ({
    cardId: positions[pos]._id,
    index: positions[pos].index,
    number: positions[pos].number,
    page: Math.floor(pos / pageSize) + 1,
    slot: (pos % pageSize) + 1,
  });

  /* Aller à la page qui contient une carte précise. */
  if (req.query.find) {
    const ref = parseCardRef(req.query.find);
    let pos = -1;

    if (ref.kind === 'index' || ref.kind === 'ref' || ref.kind === 'code') {
      pos = positions.findIndex((p) => p.index === ref.index);
    } else if (ref.kind === 'name') {
      const hit = await col.cards().findOne(
        { seriesId, ...goalCardsMatch(goal), searchName: new RegExp(escapeRegex(normalize(ref.name)), 'i') },
        { projection: { index: 1 } },
      );
      if (hit) pos = positions.findIndex((p) => p.index === hit.index);
    }

    if (pos < 0) notice = `Aucune carte « ${String(req.query.find).slice(0, 40)} » dans ${goal ? 'cet objectif' : 'cette série'}.`;
    else {
      found = describe(pos);
      page = found.page;
    }
  }

  /*
   * Quantités de toute la série, toujours : la carte des pages, le saut vers
   * une carte manquante et la vue au travers des pochettes ont tous besoin de
   * connaître la possession en dehors des pages affichées. Une seule requête
   * sur l'index seriesId, quelques milliers de lignes au plus.
   */
  const qtyById = new Map();
  {
    const items = await col.items().find({ userId, seriesId }, { projection: { cardId: 1, quantity: 1 } }).toArray();
    for (const i of items) qtyById.set(String(i.cardId), i.quantity);
  }

  /** Possession au niveau demandé, pour une position du classeur. */
  const ownedAt = (pos) => {
    const card = positions[pos];
    if (!card) return false;
    const q = qtyById.get(String(card._id)) ?? 0;
    return (level > 1 ? Math.max(0, q - (level - 1)) : q) > 0;
  };

  /*
   * Carte des pages : l'état de chaque page du classeur, au niveau demandé.
   * - complète   : toutes ses pochettes sont garnies ;
   * - incomplète : certaines garnies, d'autres non ;
   * - vide       : aucune pochette garnie.
   * C'est ce qui permet de compter les pages et d'aller droit à l'une d'elles.
   */
  const pageMap = [];
  for (let p = 1; p <= pages; p += 1) {
    const start = (p - 1) * pageSize;
    const end = Math.min(total, start + pageSize);
    let owned = 0;
    for (let pos = start; pos < end; pos += 1) if (ownedAt(pos)) owned += 1;
    const slots = end - start;
    pageMap.push({
      page: p,
      owned,
      slots,
      status: owned === slots ? 'complete' : owned === 0 ? 'empty' : 'partial',
    });
  }
  const pageStats = {
    complete: pageMap.filter((x) => x.status === 'complete').length,
    partial: pageMap.filter((x) => x.status === 'partial').length,
    empty: pageMap.filter((x) => x.status === 'empty').length,
  };

  /* Sauter à la prochaine carte manquante (ou possédée) du classeur. */
  if (!found && (req.query.seek === 'missing' || req.query.seek === 'owned')) {
    const wantOwned = req.query.seek === 'owned';
    const matches = (pos) => (wantOwned ? ownedAt(pos) : !ownedAt(pos));

    const forward = req.query.dir !== 'prev';
    const from = clampInt(req.query.from, 1, pages, page);
    let hit = -1;

    if (forward) {
      for (let i = from * pageSize; i < total; i += 1) if (matches(i)) { hit = i; break; }
    } else {
      for (let i = (from - 1) * pageSize - 1; i >= 0; i -= 1) if (matches(i)) { hit = i; break; }
    }

    if (hit < 0) {
      notice = `Aucune carte ${wantOwned ? 'possédée' : 'manquante'} ${forward ? 'après' : 'avant'} cette page.`;
    } else {
      found = describe(hit);
      page = found.page;
    }
  }

  /* Contenu des pages visibles. */
  const sheet = sheetFor(page, pages, layout.spread);
  const visible = sheet.slots.filter((s) => s.page).map((s) => s.page);
  const start = (Math.min(...visible) - 1) * pageSize;
  const end = Math.min(total, Math.max(...visible) * pageSize);
  const slice = positions.slice(start, Math.max(start, end));

  const cards = slice.length
    ? await col.cards().aggregate([
      { $match: { _id: { $in: slice.map((p) => p._id) } } },
      itemLookup(userId, { quantity: 1, tags: 1, favoriteIds: 1, firstAcquiredAt: 1, lastAcquiredAt: 1, 'copies.version': 1 }),
      { $addFields: { item: { $first: '$item' } } },
      { $addFields: ownershipFields },
      { $addFields: levelFields(level) },
      ...goalStages(goal, level),
      { $project: { item: 0, copies: 0, illustratorSearch: 0, goalVersions: 0, goalHeld: 0 } },
    ]).toArray()
    : [];

  const byId = new Map(cards.map((c) => [String(c._id), c]));
  const pageContent = (p) => {
    const offset = (p - 1) * pageSize;
    const out = [];
    for (let i = 0; i < pageSize; i += 1) {
      const pos = positions[offset + i];
      out.push(pos ? byId.get(String(pos._id)) ?? null : null);
    }
    return out;
  };

  /*
   * Classeur transparent : chaque pochette vide laisse voir la première carte
   * possédée qui occupe la même pochette, en remontant les pages.
   */
  let seeThrough = null;
  if (layout.transparent) {
    const wanted = new Map();                      // position → pochettes concernées
    for (const p of visible) {
      const content = pageContent(p);
      for (let slot = 0; slot < pageSize; slot += 1) {
        const card = content[slot];
        if (!card) continue;                       // au-delà de la série : rien à voir
        if ((card.levelQty ?? 0) > 0) continue;    // pochette garnie
        const seen = seeThroughPosition(p, slot, layout, ownedAt, total, pages);
        if (!seen) continue;
        const list = wanted.get(seen.pos) ?? [];
        list.push({ page: p, slot, depth: seen.depth });
        wanted.set(seen.pos, list);
      }
    }

    if (wanted.size) {
      const ids = [...wanted.keys()].map((pos) => positions[pos]._id);
      const ghosts = await col.cards().find(
        { _id: { $in: ids } },
        { projection: { name: 1, number: 1, index: 1, image: 1, remoteImage: 1, rarity: 1, priceEur: 1 } },
      ).toArray();
      const ghostById = new Map(ghosts.map((g) => [String(g._id), g]));

      seeThrough = {};
      for (const [pos, targets] of wanted) {
        const ghost = ghostById.get(String(positions[pos]._id));
        if (!ghost) continue;
        const from = {
          card: ghost,
          page: Math.floor(pos / pageSize) + 1,
          slot: (pos % pageSize) + 1,
          quantity: qtyById.get(String(positions[pos]._id)) ?? 0,
        };
        for (const t of targets) {
          // Profondeur impaire : on voit le dos de la carte, pas son illustration.
          seeThrough[`${t.page}:${t.slot}`] = {
            ...from,
            depth: t.depth,
            face: t.depth % 2 === 1 ? 'back' : 'front',
          };
        }
      }
    }
  }

  const slots = sheet.slots.map((s) => (s.cover
    ? { cover: s.cover }
    : {
      page: s.page,
      cards: pageContent(s.page),
      ghosts: seeThrough
        ? Array.from({ length: pageSize }, (_, i) => seeThrough[`${s.page}:${i}`] ?? null)
        : null,
    }));

  const nav = layout.spread === 2
    ? {
      sheets: pages <= 1 ? 1 : 1 + Math.ceil((pages - 1) / 2),
      sheetIndex: sheet.anchor === 1 ? 1 : Math.floor(sheet.anchor / 2) + 1,
      prev: sheet.anchor === 1 ? null : sheet.anchor === 2 ? 1 : sheet.anchor - 2,
      next: sheet.anchor === 1
        ? (pages >= 2 ? 2 : null)
        : (sheet.anchor + 2 <= pages ? sheet.anchor + 2 : null),
    }
    : {
      sheets: pages,
      sheetIndex: page,
      prev: page > 1 ? page - 1 : null,
      next: page < pages ? page + 1 : null,
    };

  res.json({
    series: {
      _id: series._id,
      name: series.name,
      alias: series.alias ?? null,
      setNumber: series.setNumber,
      totalCards: series.totalCards ?? total,
      runs: series.runs ?? 1,
      runLabels: series.runLabels ?? {},
      backImage: seriesBackImage(series),
      theme: series.theme ?? null,
      goals: series.goals,
    },
    layout,
    level,
    goal,
    pageSize,
    pages,
    total,
    page,
    firstVisible: Math.min(...visible),
    lastVisible: Math.max(...visible),
    slots,
    nav,
    found,
    notice,
    pageMap,
    pageStats,
  });
}));

/* ----------------------------------------------------------------- export */

/**
 * Exporte la série au format d'import — sert de modèle réutilisable.
 * ?images=base64 embarque les visuels dans le JSON (fichier plus lourd).
 */
router.get('/:id/export', asyncRoute(async (req, res) => {
  const series = await loadVisibleSeries(req.params.id, req.user);

  const cards = await col.cards().find({ seriesId: series._id }).sort({ index: 1 }).toArray();
  const withBase64 = req.query.images === 'base64';

  const out = {
    formatVersion: 1,
    series: {
      category: (await col.categories().findOne({ _id: series.categoryId }, { projection: { slug: 1 } }))?.slug ?? null,
      setNumber: series.setNumber,
      code: series.code,
      name: series.name,
      language: series.language,
      printedTotal: series.printedTotal,
      totalCards: cards.length,
      booster: series.booster ?? null,
      goals: series.goals ?? [],
      releaseDate: series.releaseDate,
      imageBaseDir: series.imageBaseDir,
      priceSource: series.priceSource,
      pricesUpdatedAt: series.pricesUpdatedAt,
      source: series.source,
    },
    cards: [],
  };

  for (const c of cards) {
    const card = {
      index: c.index,
      number: c.number,
      name: c.name,
      rarity: c.rarity,
      illustrator: c.illustrator,
      // On exporte le prix *source* : la majoration est réappliquée à
      // l'import, donc un aller-retour ne la cumule jamais.
      priceEur: c.basePriceEur ?? c.priceEur,
      marketPriceEur: c.priceEur,
      currency: c.currency ?? 'EUR',
      versions: c.versions ?? [],
      image: c.image,
      remoteImage: c.remoteImage,
      sourceUrl: c.sourceUrl,
      sourceId: c.sourceId,
    };
    if (withBase64 && c.image) {
      try {
        const abs = absoluteImagePath(c.image);
        if (abs) {
          const buf = await readFile(abs);
          const ext = path.extname(abs).toLowerCase();
          const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
          card.imageBase64 = `data:${mime};base64,${buf.toString('base64')}`;
          card.imageFile = path.basename(abs);
        }
      } catch { /* visuel absent : on exporte sans */ }
    }
    out.cards.push(card);
  }

  const name = `serie-${series.setNumber}-${normalize(series.name).replace(/[^a-z0-9]+/g, '-')}`;
  res.setHeader('Content-Disposition', `attachment; filename="${name}.json"`);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.send(JSON.stringify(out, null, 2));
}));

export default router;
