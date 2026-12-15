import fs from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { col } from '../db.js';
import {
  BINDER_THEMES, HttpError, MAX_LEVELS, asyncRoute, escapeRegex, marketPrice, normalize, oid, pageMeta,
  pagination, parseCardRef, parseLevel, refreshSeriesStats,
} from '../lib.js';
import { levelFields, ownershipFields, ownershipFilters, sortStage } from '../query.js';
import { PUBLIC_DIR, importSeries, saveSeriesImage } from '../import.js';

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 300 * 1024 * 1024, files: 2 },
});

/* ------------------------------------------------------------------ liste */

router.get('/', asyncRoute(async (req, res) => {
  const page = pagination(req.query, { defaultLimit: 24 });
  const filter = {};

  if (req.query.tracked === 'true') filter.tracked = true;
  if (req.query.tracked === 'false') filter.tracked = { $ne: true };
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q)), 'i');
    filter.$or = [{ name: rx }, { setNumber: rx }, { code: rx }];
  }
  if (req.query.language) filter.language = String(req.query.language).toUpperCase();
  if (req.query.status === 'complete') filter.$expr = { $gte: ['$stats.ownedDistinct', '$totalCards'] };
  if (req.query.status === 'started') {
    filter['stats.ownedDistinct'] = { $gt: 0 };
    filter.$expr = { $lt: ['$stats.ownedDistinct', '$totalCards'] };
  }
  if (req.query.status === 'empty') filter['stats.ownedDistinct'] = { $in: [0, null] };

  const sortMap = {
    name: { name: 1 },
    set: { setNumber: 1 },
    release: { releaseDate: -1, name: 1 },
    completion: { 'stats.completion': -1, name: 1 },
    value: { 'stats.valueEur': -1, name: 1 },
    owned: { 'stats.ownedQty': -1, name: 1 },
    recent: { updatedAt: -1 },
  };
  const sort = sortMap[req.query.sort] ?? { tracked: -1, name: 1 };

  const [data, total] = await Promise.all([
    col.series().find(filter).sort(sort).skip(page.skip).limit(page.limit).toArray(),
    col.series().countDocuments(filter),
  ]);

  // ?withCards=N attache les N premières cartes de chaque série, pour que la
  // liste montre les séries *avec* leurs cartes et pas seulement des chiffres.
  const preview = Math.min(24, Math.max(0, Number.parseInt(req.query.withCards, 10) || 0));
  if (preview && data.length) {
    await attachPreview(data, preview);
  }

  res.json({ data, meta: pageMeta(page, total) });
}));

/** Ajoute à chaque série un échantillon de ses cartes, état de possession inclus. */
async function attachPreview(seriesList, limit) {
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
    ? await col.items().find({ cardId: { $in: cardIds } }, { projection: { cardId: 1, quantity: 1 } }).toArray()
    : [];
  const qtyById = new Map(owned.map((o) => [String(o.cardId), o.quantity]));

  for (const s of seriesList) {
    s.preview = (byseries.get(String(s._id)) ?? []).map((c) => ({
      ...c,
      quantity: qtyById.get(String(c._id)) ?? 0,
    }));
  }
}

/** Séries suivies, pour les sélecteurs — léger et non paginé (borné à 500). */
/**
 * Recherche d'une carte dans **tout** le catalogue, par numéro ou par nom.
 *
 * Sert à désigner une carte qu'on ne possède pas encore — celle qu'on reçoit
 * dans un échange, par exemple. Déclarée avant « /:id » pour ne pas être prise
 * pour un identifiant de série.
 */
router.get('/cards/search', asyncRoute(async (req, res) => {
  const term = String(req.query.q ?? '').trim();
  if (term.length < 2) return res.json({ data: [] });

  const limit = Math.max(1, Math.min(25, Number.parseInt(req.query.limit, 10) || 10));
  const rx = new RegExp(escapeRegex(term), 'i');
  const filter = {
    $or: [{ number: rx }, { searchName: new RegExp(escapeRegex(normalize(term)), 'i') }, { name: rx }],
  };
  if (req.query.seriesId) filter.seriesId = oid(req.query.seriesId, 'série');

  const cards = await col.cards().find(filter, {
    projection: {
      name: 1, number: 1, index: 1, image: 1, remoteImage: 1, priceEur: 1,
      basePriceEur: 1, rarity: 1, seriesId: 1, setNumber: 1,
    },
  }).sort({ setNumber: 1, index: 1 }).limit(limit).toArray();

  const ids = cards.map((c) => c._id);
  const owned = ids.length
    ? await col.items().find({ cardId: { $in: ids } }, { projection: { cardId: 1, quantity: 1 } }).toArray()
    : [];
  const qty = new Map(owned.map((o) => [String(o.cardId), o.quantity]));

  const seriesIds = [...new Set(cards.map((c) => String(c.seriesId)))];
  const series = seriesIds.length
    ? await col.series().find(
      { _id: { $in: cards.map((c) => c.seriesId) } },
      { projection: { name: 1 } },
    ).toArray()
    : [];
  const names = new Map(series.map((s) => [String(s._id), s.name]));

  res.json({
    data: cards.map((c) => ({
      ...c,
      quantity: qty.get(String(c._id)) ?? 0,
      owned: (qty.get(String(c._id)) ?? 0) > 0,
      seriesName: names.get(String(c.seriesId)) ?? null,
    })),
  });
}));

router.get('/tracked', asyncRoute(async (_req, res) => {
  const data = await col.series()
    .find({ tracked: true })
    .project({
      name: 1, setNumber: 1, code: 1, language: 1, totalCards: 1, stats: 1, logo: 1,
      alias: 1, runs: 1, runLabels: 1, binder: 1, custom: 1, theme: 1,
    })
    .sort({ name: 1 })
    .limit(500)
    .toArray();
  res.json({ data });
}));

/* ----------------------------------------------------------------- import */

router.post(
  '/import',
  upload.fields([{ name: 'json', maxCount: 1 }, { name: 'images', maxCount: 1 }]),
  asyncRoute(async (req, res) => {
    let payload = null;
    let zipBuffer = null;
    const mode = req.body?.mode === 'replace' ? 'replace' : 'merge';

    const jsonFile = req.files?.json?.[0];
    if (jsonFile) {
      try {
        payload = JSON.parse(jsonFile.buffer.toString('utf8'));
      } catch (err) {
        throw new HttpError(400, `Fichier JSON illisible : ${err.message}`);
      }
    } else if (typeof req.body?.json === 'string' && req.body.json.trim()) {
      try {
        payload = JSON.parse(req.body.json);
      } catch (err) {
        throw new HttpError(400, `JSON illisible : ${err.message}`);
      }
    } else if (req.body && (req.body.series || req.body.cards)) {
      payload = req.body;
    }

    const zipFile = req.files?.images?.[0];
    if (zipFile) zipBuffer = zipFile.buffer;

    if (!payload) throw new HttpError(400, 'Aucun JSON fourni');

    const result = await importSeries(payload, zipBuffer, mode);
    res.status(201).json(result);
  }),
);

/* ------------------------------------------------------------- une série */

router.get('/:id', asyncRoute(async (req, res) => {
  const series = await col.series().findOne({ _id: oid(req.params.id, 'série') });
  if (!series) throw new HttpError(404, 'Série introuvable');

  const rarities = await col.cards().distinct('rarity', { seriesId: series._id });
  res.json({ ...series, rarities: rarities.filter(Boolean).sort() });
}));

/**
 * Réglages d'une série.
 *
 * Le vrai nom (`name`) vient de la série importée : il reste affiché partout et
 * n'est modifiable que sur une série personnelle, créée par vous. Ce que vous
 * pouvez toujours changer, c'est le *surnom* (`alias`) et le nom donné à chaque
 * niveau (`runLabels`) — un nom pour « ma série », un autre pour le 2ᵉ classeur.
 */
/** Couleur de catalogue : une clé connue, ou null pour revenir à la couleur par défaut. */
function parseTheme(raw) {
  if (raw === null || raw === '') return null;
  const key = String(raw).trim();
  if (!BINDER_THEMES.includes(key)) {
    throw new HttpError(400, `Couleur de catalogue inconnue « ${key.slice(0, 30)} »`);
  }
  return key;
}

router.patch('/:id', asyncRoute(async (req, res) => {
  const _id = oid(req.params.id, 'série');
  const current = await col.series().findOne({ _id }, { projection: { custom: 1 } });
  if (!current) throw new HttpError(404, 'Série introuvable');

  const set = { updatedAt: new Date() };

  if (req.body.tracked !== undefined) {
    set.tracked = Boolean(req.body.tracked);
    set.trackedAt = set.tracked ? new Date() : null;
  }
  if (typeof req.body.notes === 'string') set.notes = req.body.notes.slice(0, 2000);

  // Le nom officiel n'est renommable que sur une série que vous avez créée.
  if (typeof req.body.name === 'string' && req.body.name.trim()) {
    if (!current.custom) throw new HttpError(400, 'Le nom officiel d\'une série importée n\'est pas modifiable — utilisez le surnom');
    set.name = req.body.name.trim().slice(0, 120);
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

  if (req.body.binder !== undefined) {
    set.binder = normalizeBinder(req.body.binder);
  }

  if (req.body.theme !== undefined) {
    set.theme = parseTheme(req.body.theme);
  }

  const series = await col.series().findOneAndUpdate({ _id }, { $set: set }, { returnDocument: 'after' });
  if (!series) throw new HttpError(404, 'Série introuvable');
  res.json(series);
}));

/* ------------------------------------------------------- séries personnelles */

/**
 * Crée une série vide, à remplir avec des cartes non déclarées par un import.
 * Son nom est libre — c'est vous qui le définissez, et lui seul est renommable.
 */
router.post('/custom', asyncRoute(async (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  if (!name) throw new HttpError(400, 'Donnez un nom à votre série');

  const language = String(req.body?.language ?? 'FR').toUpperCase().slice(0, 5);
  let setNumber = String(req.body?.setNumber ?? '').trim().toUpperCase();

  if (setNumber && !/^[A-Za-z0-9_-]{1,16}$/.test(setNumber)) {
    throw new HttpError(400, 'Le code de série doit être court et alphanumérique (ex. « PERSO1 »)');
  }
  if (!setNumber) {
    for (let i = 1; i <= 999; i += 1) {
      const candidate = `PERSO${i}`;
      // eslint-disable-next-line no-await-in-loop
      if (!(await col.series().findOne({ setNumber: candidate, language }, { projection: { _id: 1 } }))) {
        setNumber = candidate;
        break;
      }
    }
  }
  if (!setNumber) throw new HttpError(409, 'Trop de séries personnelles — donnez un code explicite');

  const exists = await col.series().findOne({ setNumber, language }, { projection: { _id: 1 } });
  if (exists) throw new HttpError(409, `Le code « ${setNumber} » est déjà utilisé`);

  const now = new Date();
  const doc = {
    setNumber,
    language,
    code: setNumber,
    name: name.slice(0, 120),
    custom: true,
    printedTotal: 0,
    totalCards: 0,
    releaseDate: null,
    logo: null,
    imageBaseDir: `images/${setNumber}`,
    priceSource: null,
    pricesUpdatedAt: null,
    source: 'Création personnelle',
    notes: String(req.body?.notes ?? '').slice(0, 2000) || null,
    tracked: true,
    trackedAt: now,
    runs: 1,
    runLabels: {},
    theme: req.body?.theme !== undefined ? parseTheme(req.body.theme) : null,
    createdAt: now,
    updatedAt: now,
  };

  const { insertedId } = await col.series().insertOne(doc);
  await refreshSeriesStats(insertedId);
  res.status(201).json({ ...doc, _id: insertedId });
}));

/**
 * Ajoute une carte non déclarée à une série personnelle. Le numéro est
 * attribué à la suite si vous n'en donnez pas.
 */
router.post('/:id/cards', asyncRoute(async (req, res) => {
  const seriesId = oid(req.params.id, 'série');
  const series = await col.series().findOne({ _id: seriesId });
  if (!series) throw new HttpError(404, 'Série introuvable');
  if (!series.custom) {
    throw new HttpError(400, 'On n\'ajoute de carte libre qu\'à une série personnelle (créez-en une depuis « Mes séries »)');
  }

  const name = String(req.body?.name ?? '').trim();
  if (!name) throw new HttpError(400, 'Donnez un nom à la carte');

  const last = await col.cards().find({ seriesId }).project({ index: 1 }).sort({ index: -1 }).limit(1).toArray();
  let index = Number.parseInt(req.body?.index, 10);
  if (!Number.isInteger(index) || index <= 0) index = (last[0]?.index ?? 0) + 1;

  const clash = await col.cards().findOne({ seriesId, index }, { projection: { _id: 1 } });
  if (clash) throw new HttpError(409, `La carte n° ${index} existe déjà dans cette série`);

  const price = req.body?.priceEur;
  const now = new Date();

  let image = null;
  if (req.body?.imageBase64) {
    image = await saveSeriesImage(series.setNumber, String(index).padStart(3, '0'), req.body.imageBase64);
  }

  const doc = {
    seriesId,
    setNumber: series.setNumber,
    seriesCode: series.code,
    seriesName: series.name,
    language: series.language,
    index,
    number: String(req.body?.number ?? '').trim() || `${String(index).padStart(3, '0')}/${series.setNumber}`,
    name: name.slice(0, 160),
    searchName: normalize(name),
    rarity: String(req.body?.rarity ?? '').trim() || null,
    illustrator: String(req.body?.illustrator ?? '').trim() || null,
    basePriceEur: price === null || price === undefined || price === '' ? null : Number(price),
    priceEur: marketPrice(price),
    currency: 'EUR',
    versions: Array.isArray(req.body?.versions) ? req.body.versions.map(String) : [],
    image,
    remoteImage: null,
    sourceUrl: null,
    sourceId: null,
    extra: null,
    createdAt: now,
    updatedAt: now,
  };
  if (doc.basePriceEur !== null && !Number.isFinite(doc.basePriceEur)) {
    throw new HttpError(400, '« priceEur » doit être un nombre');
  }

  const { insertedId } = await col.cards().insertOne(doc);
  const totalCards = await col.cards().countDocuments({ seriesId });
  await col.series().updateOne({ _id: seriesId }, { $set: { totalCards, printedTotal: totalCards, updatedAt: now } });
  const stats = await refreshSeriesStats(seriesId);

  res.status(201).json({ card: { ...doc, _id: insertedId }, totalCards, stats });
}));

router.delete('/:id', asyncRoute(async (req, res) => {
  const _id = oid(req.params.id, 'série');
  const series = await col.series().findOne({ _id });
  if (!series) throw new HttpError(404, 'Série introuvable');

  await col.items().deleteMany({ seriesId: _id });
  await col.cards().deleteMany({ seriesId: _id });
  await col.series().deleteOne({ _id });
  res.json({ deleted: true, series: series.name });
}));

/* ------------------------------------------------- cartes d'une série */

router.get('/:id/cards', asyncRoute(async (req, res) => {
  const seriesId = oid(req.params.id, 'série');
  const page = pagination(req.query);
  const level = parseLevel(req.query.level);
  const { stages, filter } = ownershipFilters(req.query, { level });
  const { sort, key, dir } = sortStage(req.query);

  const pipeline = [
    { $match: { seriesId } },
    {
      $lookup: {
        from: 'items', localField: '_id', foreignField: 'cardId', as: 'item',
        pipeline: [{ $project: { quantity: 1, tags: 1, favoriteIds: 1, copies: 1, firstAcquiredAt: 1, lastAcquiredAt: 1, note: 1 } }],
      },
    },
    { $addFields: { item: { $first: '$item' } } },
    { $addFields: ownershipFields },
    { $addFields: levelFields(level) },
    ...stages,
    { $project: { item: 0, illustratorSearch: 0 } },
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
    meta: { ...pageMeta(page, total), filter, sort: key, dir, level },
    selectionValueEur: Math.round((result?.value?.[0]?.v ?? 0) * 100) / 100,
  });
}));

/**
 * Compteurs d'une série : un par onglet de filtre, plus les mesures de
 * possession. `duplicates` compte des cartes (ce que la liste affiche) ;
 * `duplicatedCopies` compte leurs exemplaires (ce que les totaux affichent).
 */
router.get('/:id/counts', asyncRoute(async (req, res) => {
  const seriesId = oid(req.params.id, 'série');
  const level = parseLevel(req.query.level);

  const [row] = await col.cards().aggregate([
    { $match: { seriesId } },
    { $lookup: { from: 'items', localField: '_id', foreignField: 'cardId', as: 'item', pipeline: [{ $project: { quantity: 1, tags: 1, favoriteIds: 1 } }] } },
    { $addFields: { item: { $first: '$item' }, qty: { $ifNull: [{ $first: '$item.quantity' }, 0] } } },
    // Exemplaires restants à partir du niveau demandé : au niveau 2, une carte
    // détenue 2 fois en garnit l'emplacement, une carte détenue 1 fois non.
    { $addFields: { lqty: level > 1 ? { $max: [0, { $subtract: ['$qty', level - 1] }] } : '$qty' } },
    {
      $group: {
        _id: null,
        all: { $sum: 1 },
        owned: { $sum: { $cond: [{ $gt: ['$lqty', 0] }, 1, 0] } },
        missing: { $sum: { $cond: [{ $gt: ['$lqty', 0] }, 0, 1] } },
        duplicates: { $sum: { $cond: [{ $gt: ['$lqty', 1] }, 1, 0] } },
        singles: { $sum: { $cond: [{ $eq: ['$lqty', 1] }, 1, 0] } },
        copies: { $sum: '$lqty' },
        duplicatedCopies: { $sum: { $cond: [{ $gt: ['$lqty', 1] }, '$lqty', 0] } },
        favorites: { $sum: { $cond: [{ $gt: [{ $size: { $ifNull: ['$item.favoriteIds', []] } }, 0] }, 1, 0] } },
        tagged: { $sum: { $cond: [{ $gt: [{ $size: { $ifNull: ['$item.tags', []] } }, 0] }, 1, 0] } },
      },
    },
  ]).toArray();

  res.json({
    ...(row ?? {
      all: 0, owned: 0, missing: 0, duplicates: 0, singles: 0,
      copies: 0, duplicatedCopies: 0, favorites: 0, tagged: 0,
    }),
    level,
  });
}));

router.post('/:id/refresh-stats', asyncRoute(async (req, res) => {
  const stats = await refreshSeriesStats(oid(req.params.id, 'série'));
  if (!stats) throw new HttpError(404, 'Série introuvable');
  res.json(stats);
}));

/* ---------------------------------------------------------------- classeur */

function clampInt(value, min, max, fallback) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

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
 * Position que l'on voit **au travers** d'une pochette vide.
 *
 * Une feuille de classeur a deux faces : la pochette de la page P partage son
 * plastique avec celle de la page P−1, mais vue de l'autre côté — les colonnes
 * sont donc inversées. En remontant d'une page de plus, on retrouve le sens
 * d'origine, et ainsi de suite.
 *
 * Exemple en 3 × 3 : la 3ᵉ pochette de la page 4 (carte 30) donne sur la 1ʳᵉ
 * pochette de la page 3 (carte 19) ; si celle-ci est vide aussi, on voit la 3ᵉ
 * pochette de la page 2 (carte 12). On s'arrête à la première carte possédée :
 * c'est exactement ce qu'un vrai classeur laisse apparaître.
 */
/*
 * Dos de carte propre à la série, si l'utilisateur en a déposé un.
 *
 * Aucun visuel ne vient d'ailleurs : on ne cherche qu'un fichier déjà présent
 * dans le dossier d'images de la série, nommé « dos ». Sans lui, le client
 * dessine un dos générique.
 */
function seriesBackImage(series) {
  const set = series?.setNumber;
  if (!set) return null;
  for (const ext of ['webp', 'png', 'jpg', 'jpeg']) {
    const rel = `images/${set}/dos.${ext}`;
    if (fs.existsSync(path.join(PUBLIC_DIR, rel))) return `/${rel}`;
  }
  return null;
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
 * Paramètres : `rows`/`cols` (format des pochettes), `spread` (1 ou 2 pages),
 * `page` (page exacte), `level` (quelle fois on fait la série), `find` (aller à
 * la page contenant une carte) et `seek=missing|owned` + `from` + `dir`
 * (sauter à la prochaine carte manquante ou possédée).
 */
router.get('/:id/binder', asyncRoute(async (req, res) => {
  const seriesId = oid(req.params.id, 'série');
  const series = await col.series().findOne(
    { _id: seriesId },
    { projection: { name: 1, alias: 1, setNumber: 1, language: 1, totalCards: 1, runs: 1, runLabels: 1, binder: 1, stats: 1, theme: 1, custom: 1 } },
  );
  if (!series) throw new HttpError(404, 'Série introuvable');

  const layout = normalizeBinder({
    rows: req.query.rows ?? series.binder?.rows,
    cols: req.query.cols ?? series.binder?.cols,
    spread: req.query.spread ?? series.binder?.spread,
    transparent: req.query.transparent ?? series.binder?.transparent,
  });
  const pageSize = layout.rows * layout.cols;
  const level = parseLevel(req.query.level);

  // L'ordre d'un classeur est celui des numéros : on garde la liste des
  // positions pour pouvoir dire sur quelle page tombe telle carte.
  const positions = await col.cards()
    .find({ seriesId })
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
        { seriesId, searchName: new RegExp(escapeRegex(normalize(ref.name)), 'i') },
        { projection: { index: 1 } },
      );
      if (hit) pos = positions.findIndex((p) => p.index === hit.index);
    }

    if (pos < 0) notice = `Aucune carte « ${String(req.query.find).slice(0, 40)} » dans cette série.`;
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
    const items = await col.items().find({ seriesId }, { projection: { cardId: 1, quantity: 1 } }).toArray();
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
      {
        $lookup: {
          from: 'items', localField: '_id', foreignField: 'cardId', as: 'item',
          pipeline: [{ $project: { quantity: 1, tags: 1, favoriteIds: 1, firstAcquiredAt: 1, lastAcquiredAt: 1 } }],
        },
      },
      { $addFields: { item: { $first: '$item' } } },
      { $addFields: ownershipFields },
      { $addFields: levelFields(level) },
      { $project: { item: 0, illustratorSearch: 0 } },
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
    },
    layout,
    level,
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
  const series = await col.series().findOne({ _id: oid(req.params.id, 'série') });
  if (!series) throw new HttpError(404, 'Série introuvable');

  const cards = await col.cards().find({ seriesId: series._id }).sort({ index: 1 }).toArray();
  const withBase64 = req.query.images === 'base64';

  const out = {
    formatVersion: 1,
    series: {
      setNumber: series.setNumber,
      code: series.code,
      name: series.name,
      language: series.language,
      printedTotal: series.printedTotal,
      totalCards: cards.length,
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
        const abs = path.join(PUBLIC_DIR, c.image);
        if (abs.startsWith(PUBLIC_DIR)) {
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
