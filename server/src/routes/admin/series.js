import { rm } from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { ObjectId } from 'mongodb';
import { col } from '../../db.js';
import {
  HttpError, asyncRoute, escapeRegex, marketPrice, normalize, oid, pageMeta, pagination, parseBooster,
} from '../../lib.js';
import { actorOf, audit, diff } from '../../audit.js';
import { can } from '../../auth/roles.js';
import { attachCategories } from '../../access.js';
import { importSeries, syncItemSnapshots } from '../../import.js';
import {
  PUBLIC_DIR, absoluteImagePath, decodeBase64Image, imageBaseDirFor, writeSeriesImage,
} from '../../images.js';
import { refreshSeriesCatalog } from '../../user-stats.js';
import { assertGoalsMatch, parseGoals } from '../../goals.js';
import {
  STATUS_LABELS, assertCanEditSeries, canEditSeries, loadTarget, publishDirectly, submitForReview, withdrawReview,
} from '../../workflow.js';
import { readSeriesPayload } from '../series.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 300 * 1024 * 1024, files: 2 } });

const STATUSES = Object.keys(STATUS_LABELS);
const loadSeries = (id) => loadTarget('series', id);

/** Ce que le compte peut faire de cette série : l'interface n'affiche que ça. */
function rightsOn(user, series) {
  const editable = canEditSeries(user, series);
  const isAuthor = String(series.createdBy?._id ?? '') === String(user._id);
  return {
    edit: editable,
    editPrices: series.status === 'published' ? can(user, 'card.price') : editable,
    submit: ['draft', 'rejected'].includes(series.status) && (isAuthor || can(user, 'drafts.editAny')),
    withdraw: series.status === 'pending'
      && (String(series.review?.submittedBy?._id ?? '') === String(user._id) || user.role === 'superadmin'),
    publish: user.role === 'superadmin' && series.status !== 'published',
    delete: series.status === 'published' ? user.role === 'superadmin' : editable,
  };
}

/** Catégorie existante et publiée : une série ne se range pas dans une catégorie en attente. */
async function publishedCategoryId(raw) {
  const id = oid(raw, 'catégorie');
  const category = await col.categories().findOne({ _id: id, status: 'published' }, { projection: { _id: 1 } });
  if (!category) throw new HttpError(400, 'Choisissez une catégorie publiée');
  return id;
}

/* ------------------------------------------------------------------ liste */

router.get('/', asyncRoute(async (req, res) => {
  const page = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const base = { ownerId: null };
  if (req.query.category) base.categoryId = oid(req.query.category, 'catégorie');
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q)), 'i');
    base.$or = [{ name: rx }, { setNumber: rx }, { code: rx }];
  }
  if (req.query.mine === '1') base['createdBy._id'] = req.user._id;
  if (req.query.assigned === '1') base['review.assignedTo._id'] = req.user._id;

  const filter = { ...base };
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;

  const sorts = {
    updated: { updatedAt: -1, _id: -1 },
    name: { name: 1, _id: 1 },
    created: { createdAt: -1, _id: -1 },
    cards: { totalCards: -1, _id: 1 },
  };

  const [rows, total, byStatus] = await Promise.all([
    col.series().find(filter, {
      projection: {
        name: 1, setNumber: 1, code: 1, language: 1, categoryId: 1, status: 1, totalCards: 1,
        catalogValueEur: 1, createdBy: 1, updatedBy: 1, createdAt: 1, updatedAt: 1, publishedAt: 1,
        publishedBy: 1, review: 1, rejection: 1, releaseDate: 1,
      },
    }).sort(sorts[req.query.sort] ?? sorts.updated).skip(page.skip).limit(page.limit).toArray(),
    col.series().countDocuments(filter),
    col.series().aggregate([{ $match: base }, { $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
  ]);

  const data = (await attachCategories(rows)).map((s) => ({ ...s, rights: rightsOn(req.user, s) }));
  res.json({
    data,
    meta: pageMeta(page, total),
    counts: Object.fromEntries(STATUSES.map((st) => [st, byStatus.find((b) => b._id === st)?.n ?? 0])),
  });
}));

/* -------------------------------------------------------- création, import */

router.post('/', asyncRoute(async (req, res) => {
  const categoryId = await publishedCategoryId(req.body?.categoryId);
  const name = String(req.body?.name ?? '').trim().slice(0, 120);
  if (!name) throw new HttpError(400, 'Donnez un nom à la série');
  const setNumber = String(req.body?.setNumber ?? '').trim();
  if (!/^[A-Za-z0-9_-]{1,16}$/.test(setNumber)) {
    throw new HttpError(400, 'Le code de série doit être court et alphanumérique (ex. « 103 », « OP01 »)');
  }
  const language = String(req.body?.language ?? 'FR').toUpperCase().slice(0, 5);
  if (await col.series().findOne({ ownerId: null, categoryId, setNumber, language }, { projection: { _id: 1 } })) {
    throw new HttpError(409, `La série « ${setNumber} » (${language}) existe déjà dans cette catégorie`);
  }

  const now = new Date();
  const signature = actorOf(req.user);
  const _id = new ObjectId();
  const doc = {
    _id,
    ownerId: null,
    categoryId,
    setNumber,
    language,
    code: String(req.body?.code ?? setNumber).toUpperCase().slice(0, 16),
    name,
    status: 'draft',
    printedTotal: Number(req.body?.printedTotal) || 0,
    booster: req.body?.booster !== undefined ? parseBooster(req.body.booster) : null,
    goals: req.body?.goals !== undefined ? parseGoals(req.body.goals) : [],
    totalCards: 0,
    catalogValueEur: 0,
    releaseDate: req.body?.releaseDate ? new Date(req.body.releaseDate) : null,
    logo: null,
    imageBaseDir: imageBaseDirFor({ ownerId: null, seriesId: _id }),
    priceSource: req.body?.priceSource ? String(req.body.priceSource).slice(0, 120) : null,
    pricesUpdatedAt: null,
    source: req.body?.source ? String(req.body.source).slice(0, 300) : null,
    notes: req.body?.notes ? String(req.body.notes).slice(0, 2000) : null,
    createdAt: now,
    updatedAt: now,
    createdBy: signature,
    updatedBy: signature,
  };
  if (doc.releaseDate && Number.isNaN(doc.releaseDate.getTime())) doc.releaseDate = null;

  await col.series().insertOne(doc);
  await audit(req.user, 'series.create', { type: 'series', id: _id, label: name });
  res.status(201).json({ ...doc, rights: rightsOn(req.user, doc) });
}));

/**
 * Import d'une série dans le catalogue, depuis un JSON (visuels en base64 dans
 * le JSON, ou dans une archive ZIP). Une nouvelle série arrive en brouillon ;
 * une série existante n'est complétée que si l'on a le droit de la modifier.
 */
router.post(
  '/import',
  upload.fields([{ name: 'json', maxCount: 1 }, { name: 'images', maxCount: 1 }]),
  asyncRoute(async (req, res) => {
    const payload = readSeriesPayload(req);
    const categoryId = await publishedCategoryId(req.body?.categoryId);
    const mode = req.body?.mode === 'replace' ? 'replace' : 'merge';

    const result = await importSeries(payload, req.files?.images?.[0]?.buffer ?? null, mode, {
      ownerId: null,
      categoryId,
      actor: req.user,
      status: 'draft',
      guard: async (existing) => { if (existing) assertCanEditSeries(req.user, existing); },
    });
    await audit(req.user, result.created ? 'series.import' : 'series.reimport', {
      type: 'series', id: result.seriesId, label: result.series.name,
    }, {
      meta: {
        mode, cards: result.cardsImported, images: result.imagesWritten, missingImages: result.imagesMissing.length,
      },
    });

    const publish = req.body?.publish === true || req.body?.publish === 'true';
    if (publish && result.series.status !== 'published') await publishDirectly(req.user, 'series', result.seriesId);

    const fresh = await col.series().findOne({ _id: result.seriesId });
    res.status(201).json({ ...result, series: { ...fresh, rights: rightsOn(req.user, fresh) } });
  }),
);

/* -------------------------------------------------------------- une série */

router.get('/:id', asyncRoute(async (req, res) => {
  const series = await loadSeries(req.params.id);
  const [withCategory] = await attachCategories([series]);
  const [counts] = await col.cards().aggregate([
    { $match: { seriesId: series._id } },
    {
      $group: {
        _id: null,
        cards: { $sum: 1 },
        withoutImage: { $sum: { $cond: [{ $or: [{ $eq: ['$image', null] }, { $not: ['$image'] }] }, 1, 0] } },
        withoutPrice: { $sum: { $cond: [{ $eq: [{ $ifNull: ['$basePriceEur', null] }, null] }, 1, 0] } },
        value: { $sum: { $ifNull: ['$priceEur', 0] } },
      },
    },
  ]).toArray();
  const [collectors, review] = await Promise.all([
    col.items().distinct('userId', { seriesId: series._id }),
    series.review?._id ? col.reviews().findOne({ _id: series.review._id }) : null,
  ]);
  const rarities = (await col.cards().distinct('rarity', { seriesId: series._id })).filter(Boolean).sort();

  res.json({
    ...withCategory,
    statusLabel: STATUS_LABELS[series.status] ?? series.status,
    counts: {
      cards: counts?.cards ?? 0,
      withoutImage: counts?.withoutImage ?? 0,
      withoutPrice: counts?.withoutPrice ?? 0,
      valueEur: Math.round((counts?.value ?? 0) * 100) / 100,
      collectors: collectors.length,
    },
    rarities,
    reviewDoc: review,
    rights: rightsOn(req.user, series),
  });
}));

const SERIES_FIELDS = ['name', 'code', 'setNumber', 'language', 'categoryId', 'releaseDate', 'printedTotal', 'booster', 'goals', 'source', 'priceSource', 'notes'];

router.patch('/:id', asyncRoute(async (req, res) => {
  const series = await loadSeries(req.params.id);
  assertCanEditSeries(req.user, series);

  const b = req.body ?? {};
  const next = {};
  if (b.name !== undefined) {
    next.name = String(b.name).trim().slice(0, 120);
    if (!next.name) throw new HttpError(400, 'Le nom ne peut pas être vide');
  }
  if (b.code !== undefined) next.code = String(b.code).trim().toUpperCase().slice(0, 16) || series.setNumber;
  if (b.setNumber !== undefined) {
    next.setNumber = String(b.setNumber).trim();
    if (!/^[A-Za-z0-9_-]{1,16}$/.test(next.setNumber)) throw new HttpError(400, 'Code de série invalide');
  }
  if (b.language !== undefined) next.language = String(b.language).toUpperCase().slice(0, 5) || 'FR';
  if (b.categoryId !== undefined) next.categoryId = await publishedCategoryId(b.categoryId);
  if (b.releaseDate !== undefined) {
    const d = b.releaseDate ? new Date(b.releaseDate) : null;
    next.releaseDate = d && !Number.isNaN(d.getTime()) ? d : null;
  }
  if (b.printedTotal !== undefined) next.printedTotal = Math.max(0, Number.parseInt(b.printedTotal, 10) || 0);
  // Le booster : combien de cartes un lot d'ajout accepte pour cette série (null : 50, répétitions non comptées).
  if (b.booster !== undefined) next.booster = parseBooster(b.booster);
  // Les objectifs : quelles cartes font le set principal, le master set, le master ultra set (goals.js).
  if (b.goals !== undefined) {
    next.goals = parseGoals(b.goals);
    assertGoalsMatch(next.goals, await col.cards().find({ seriesId: series._id }, { projection: { index: 1, versions: 1 } }).toArray());
  }
  for (const f of ['source', 'priceSource', 'notes']) {
    if (b[f] !== undefined) next[f] = b[f] ? String(b[f]).slice(0, f === 'notes' ? 2000 : 300) : null;
  }

  const key = {
    ownerId: null,
    categoryId: next.categoryId ?? series.categoryId,
    setNumber: next.setNumber ?? series.setNumber,
    language: next.language ?? series.language,
  };
  const clash = await col.series().findOne({ ...key, _id: { $ne: series._id } }, { projection: { _id: 1 } });
  if (clash) throw new HttpError(409, 'Une autre série a déjà ce code, cette langue et cette catégorie');

  const changes = diff(series, { ...series, ...next }, SERIES_FIELDS);
  if (!changes.length) return res.json({ ...series, rights: rightsOn(req.user, series) });

  const now = new Date();
  const signature = actorOf(req.user);
  await col.series().updateOne({ _id: series._id }, { $set: { ...next, updatedAt: now, updatedBy: signature } });

  // Ce que les cartes et les collections recopient de la série suit.
  const mirrored = changes.some((c) => ['name', 'code', 'setNumber', 'language', 'categoryId'].includes(c.field));
  if (mirrored) {
    const fresh = { ...series, ...next };
    await col.cards().updateMany({ seriesId: series._id }, {
      $set: {
        seriesName: fresh.name, seriesCode: fresh.code, setNumber: fresh.setNumber,
        language: fresh.language, categoryId: fresh.categoryId,
      },
    });
    await col.items().updateMany({ seriesId: series._id }, {
      $set: {
        categoryId: fresh.categoryId, setNumber: fresh.setNumber,
        'card.seriesName': fresh.name, 'card.seriesCode': fresh.code,
        'card.setNumber': fresh.setNumber, 'card.categoryId': fresh.categoryId,
      },
    });
    await col.movements().updateMany({ 'out.seriesId': series._id }, { $set: { categoryId: fresh.categoryId } });
  }
  if (mirrored || changes.some((c) => c.field === 'goals')) await refreshSeriesCatalog(series._id);

  await audit(req.user, 'series.update', { type: 'series', id: series._id, label: next.name ?? series.name }, { changes });
  const fresh = await col.series().findOne({ _id: series._id });
  res.json({ ...fresh, rights: rightsOn(req.user, fresh) });
}));

router.delete('/:id', asyncRoute(async (req, res) => {
  const series = await loadSeries(req.params.id);
  if (!rightsOn(req.user, series).delete) throw new HttpError(403, 'Vous ne pouvez pas supprimer cette série');
  const collectors = await col.items().countDocuments({ seriesId: series._id });
  if (collectors) {
    throw new HttpError(409, `Des collectionneurs possèdent ${collectors} carte(s) de cette série : elle ne peut pas être supprimée`);
  }

  await col.cards().deleteMany({ seriesId: series._id });
  await col.userSeries().deleteMany({ seriesId: series._id });
  await col.reviews().updateMany(
    { type: 'series', targetId: series._id, status: 'pending' },
    { $set: { status: 'withdrawn', decidedAt: new Date(), decidedBy: actorOf(req.user) } },
  );
  await col.series().deleteOne({ _id: series._id });

  // Les visuels d'une série créée dans Kibôtos ont leur propre dossier.
  const dir = absoluteImagePath(`${series.imageBaseDir}/x`);
  const ownDir = path.join(PUBLIC_DIR, 'images', 's') + path.sep;
  if (dir && dir.startsWith(ownDir)) await rm(path.dirname(dir), { recursive: true, force: true });

  await audit(req.user, 'series.delete', { type: 'series', id: series._id, label: series.name }, {
    meta: { status: series.status, cards: series.totalCards },
  });
  res.json({ deleted: true });
}));

/* -------------------------------------------------------------- validation */

router.post('/:id/submit', asyncRoute(async (req, res) => {
  const review = await submitForReview(req.user, 'series', req.params.id, {
    assignedTo: req.body?.assignedTo, message: req.body?.message,
  });
  res.status(201).json(review);
}));

router.post('/:id/withdraw', asyncRoute(async (req, res) => {
  await withdrawReview(req.user, 'series', req.params.id);
  res.json({ ok: true });
}));

router.post('/:id/publish', asyncRoute(async (req, res) => {
  await publishDirectly(req.user, 'series', req.params.id);
  res.json({ ok: true });
}));

/* --------------------------------------------------------------- cartes */

/** Toutes les cartes de la série, réduites à ce qu'il faut pour composer ses objectifs. */
router.get('/:id/goals', asyncRoute(async (req, res) => {
  const series = await loadSeries(req.params.id);
  const cards = await col.cards()
    .find({ seriesId: series._id }, { projection: { _id: 0, index: 1, number: 1, name: 1, rarity: 1, versions: 1 } })
    .sort({ index: 1 })
    .toArray();
  res.json({
    goals: series.goals ?? [],
    counts: series.goalCounts ?? {},
    cards: cards.map((c) => ({ ...c, versions: c.versions ?? [] })),
  });
}));

router.get('/:id/cards', asyncRoute(async (req, res) => {
  const series = await loadSeries(req.params.id);
  const page = pagination(req.query, { defaultLimit: 25, maxLimit: 200 });
  const filter = { seriesId: series._id };
  if (req.query.q) {
    const raw = String(req.query.q).trim();
    filter.$or = [
      { searchName: new RegExp(escapeRegex(normalize(raw)), 'i') },
      { number: new RegExp(escapeRegex(raw), 'i') },
      { illustrator: new RegExp(escapeRegex(raw), 'i') },
    ];
    if (/^\d+$/.test(raw)) filter.$or.push({ index: Number(raw) });
  }
  if (req.query.rarity) filter.rarity = String(req.query.rarity);
  if (req.query.missing === 'image') filter.$and = [{ $or: [{ image: null }, { image: { $exists: false } }] }];
  if (req.query.missing === 'price') filter.basePriceEur = null;

  const sorts = {
    index: { index: 1 },
    name: { searchName: 1, index: 1 },
    price: { priceEur: -1, index: 1 },
    updated: { updatedAt: -1, index: 1 },
  };

  const [cards, total] = await Promise.all([
    col.cards().find(filter).sort(sorts[req.query.sort] ?? sorts.index).skip(page.skip).limit(page.limit).toArray(),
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

  res.json({
    data: cards.map((c) => ({ ...c, collectors: ownersBy.get(String(c._id)) ?? 0 })),
    meta: pageMeta(page, total),
    rights: rightsOn(req.user, series),
  });
}));

function parsePrice(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  const p = Number(String(raw).replace(',', '.'));
  if (!Number.isFinite(p) || p < 0 || p > 1_000_000) throw new HttpError(400, 'Prix invalide');
  return Math.round(p * 100) / 100;
}

router.post('/:id/cards', asyncRoute(async (req, res) => {
  const series = await loadSeries(req.params.id);
  assertCanEditSeries(req.user, series);

  const name = String(req.body?.name ?? '').trim().slice(0, 160);
  if (!name) throw new HttpError(400, 'Donnez un nom à la carte');
  const last = await col.cards().find({ seriesId: series._id }).project({ index: 1 }).sort({ index: -1 }).limit(1).toArray();
  let index = Number.parseInt(req.body?.index, 10);
  if (!Number.isInteger(index) || index <= 0) index = (last[0]?.index ?? 0) + 1;
  if (await col.cards().findOne({ seriesId: series._id, index }, { projection: { _id: 1 } })) {
    throw new HttpError(409, `La carte n° ${index} existe déjà`);
  }

  const basePriceEur = parsePrice(req.body?.basePriceEur ?? req.body?.priceEur);
  if (basePriceEur !== null && series.status === 'published' && !can(req.user, 'card.price')) {
    throw new HttpError(403, 'Les prix d\'une série publiée sont fixés par un super administrateur');
  }

  let image = null;
  if (req.body?.imageBase64) {
    const { buf, ext } = decodeBase64Image(req.body.imageBase64, 'Visuel');
    image = await writeSeriesImage(series, String(index).padStart(3, '0'), buf, ext);
  }

  const now = new Date();
  const signature = actorOf(req.user);
  const doc = {
    seriesId: series._id,
    categoryId: series.categoryId,
    ownerId: null,
    published: series.status === 'published',
    setNumber: series.setNumber,
    seriesCode: series.code,
    seriesName: series.name,
    language: series.language,
    index,
    number: String(req.body?.number ?? '').trim().slice(0, 40) || `${String(index).padStart(3, '0')}/${series.setNumber}`,
    name,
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
  await col.series().updateOne({ _id: series._id }, { $set: { updatedAt: now, updatedBy: signature } });
  await refreshSeriesCatalog(series._id);
  await audit(req.user, 'card.create', {
    type: 'card', id: insertedId, label: `${doc.number} ${doc.name}`, seriesId: series._id,
  });
  res.status(201).json({ ...doc, _id: insertedId, collectors: 0 });
}));

const CARD_FIELDS = ['index', 'number', 'name', 'rarity', 'illustrator', 'basePriceEur', 'versions', 'image'];

async function loadCardWithSeries(cardId) {
  const card = await col.cards().findOne({ _id: oid(cardId, 'carte') });
  if (!card || card.ownerId) throw new HttpError(404, 'Carte introuvable');
  const series = await loadSeries(card.seriesId);
  return { card, series };
}

router.patch('/cards/:cardId', asyncRoute(async (req, res) => {
  const { card, series } = await loadCardWithSeries(req.params.cardId);
  const b = req.body ?? {};
  const next = {};

  if (b.name !== undefined) {
    next.name = String(b.name).trim().slice(0, 160);
    if (!next.name) throw new HttpError(400, 'Le nom ne peut pas être vide');
    next.searchName = normalize(next.name);
  }
  if (b.number !== undefined) next.number = String(b.number).trim().slice(0, 40) || card.number;
  if (b.index !== undefined) {
    const index = Number.parseInt(b.index, 10);
    if (!Number.isInteger(index) || index <= 0) throw new HttpError(400, 'Position invalide');
    if (index !== card.index && await col.cards().findOne({ seriesId: series._id, index }, { projection: { _id: 1 } })) {
      throw new HttpError(409, `La position ${index} est déjà prise`);
    }
    next.index = index;
  }
  if (b.rarity !== undefined) next.rarity = String(b.rarity ?? '').trim().slice(0, 60) || null;
  if (b.illustrator !== undefined) next.illustrator = String(b.illustrator ?? '').trim().slice(0, 80) || null;
  if (b.versions !== undefined) next.versions = Array.isArray(b.versions) ? b.versions.map(String).slice(0, 20) : [];
  if (b.basePriceEur !== undefined) {
    next.basePriceEur = parsePrice(b.basePriceEur);
    next.priceEur = marketPrice(next.basePriceEur);
  }

  const priceChanged = next.basePriceEur !== undefined && next.basePriceEur !== (card.basePriceEur ?? null);
  const otherChange = Object.keys(next).some((k) => !['basePriceEur', 'priceEur'].includes(k))
    || b.imageBase64 || b.removeImage;

  // Un prix publié se fixe par un super administrateur ; le reste suit les droits d'édition.
  if (priceChanged && series.status === 'published' && !can(req.user, 'card.price')) {
    throw new HttpError(403, 'Les prix d\'une série publiée sont fixés par un super administrateur');
  }
  if (otherChange || (priceChanged && series.status !== 'published')) assertCanEditSeries(req.user, series);

  if (b.imageBase64) {
    const { buf, ext } = decodeBase64Image(b.imageBase64, 'Visuel');
    next.image = await writeSeriesImage(series, `${String(next.index ?? card.index).padStart(3, '0')}-${Date.now().toString(36)}`, buf, ext);
  } else if (b.removeImage) {
    next.image = null;
  }

  const changes = diff(card, { ...card, ...next }, CARD_FIELDS);
  if (!changes.length) return res.json(card);

  const now = new Date();
  const signature = actorOf(req.user);
  await col.cards().updateOne({ _id: card._id }, { $set: { ...next, updatedAt: now, updatedBy: signature } });
  await col.series().updateOne({ _id: series._id }, { $set: { updatedAt: now, updatedBy: signature } });

  await syncItemSnapshots(series._id, [card._id]);
  await refreshSeriesCatalog(series._id);

  const label = `${next.number ?? card.number} ${next.name ?? card.name}`;
  const priceOnly = changes.every((c) => c.field === 'basePriceEur');
  await audit(req.user, priceOnly ? 'card.price' : 'card.update', {
    type: 'card', id: card._id, label, seriesId: series._id,
  }, { changes });

  const fresh = await col.cards().findOne({ _id: card._id });
  const collectors = await col.items().countDocuments({ cardId: card._id });
  res.json({ ...fresh, collectors });
}));

router.delete('/cards/:cardId', asyncRoute(async (req, res) => {
  const { card, series } = await loadCardWithSeries(req.params.cardId);
  assertCanEditSeries(req.user, series);
  const collectors = await col.items().countDocuments({ cardId: card._id });
  if (collectors) throw new HttpError(409, `${collectors} collectionneur(s) possèdent cette carte : elle ne peut pas être supprimée`);

  await col.cards().deleteOne({ _id: card._id });
  await refreshSeriesCatalog(series._id);
  await audit(req.user, 'card.delete', {
    type: 'card', id: card._id, label: `${card.number} ${card.name}`, seriesId: series._id,
  });
  res.json({ deleted: true });
}));

/**
 * Prix de plusieurs cartes d'un coup : `[{ cardId, basePriceEur }]`. Le prix
 * saisi est le prix source ; la valeur retenue (+60 %) en découle.
 */
router.patch('/:id/prices', asyncRoute(async (req, res) => {
  const series = await loadSeries(req.params.id);
  if (series.status === 'published') {
    if (!can(req.user, 'card.price')) throw new HttpError(403, 'Les prix d\'une série publiée sont fixés par un super administrateur');
  } else {
    assertCanEditSeries(req.user, series);
  }
  const list = Array.isArray(req.body?.prices) ? req.body.prices.slice(0, 2000) : [];
  if (!list.length) throw new HttpError(400, 'Aucun prix à enregistrer');

  const ids = list.map((p) => oid(p.cardId, 'carte'));
  const cards = await col.cards().find({ _id: { $in: ids }, seriesId: series._id }).toArray();
  const byId = new Map(cards.map((c) => [String(c._id), c]));
  const now = new Date();
  const signature = actorOf(req.user);

  const ops = [];
  const changed = [];
  for (const p of list) {
    const card = byId.get(String(p.cardId));
    if (!card) continue;
    const basePriceEur = parsePrice(p.basePriceEur);
    if (basePriceEur === (card.basePriceEur ?? null)) continue;
    ops.push({
      updateOne: {
        filter: { _id: card._id },
        update: { $set: { basePriceEur, priceEur: marketPrice(basePriceEur), updatedAt: now, updatedBy: signature } },
      },
    });
    changed.push({ card, from: card.basePriceEur ?? null, to: basePriceEur });
  }
  if (!ops.length) return res.json({ updated: 0 });

  await col.cards().bulkWrite(ops, { ordered: false });
  await col.series().updateOne({ _id: series._id }, { $set: { updatedAt: now, updatedBy: signature, pricesUpdatedAt: now } });
  await syncItemSnapshots(series._id, changed.map((c) => c.card._id));
  await refreshSeriesCatalog(series._id);

  for (const c of changed) {
    await audit(req.user, 'card.price', {
      type: 'card', id: c.card._id, label: `${c.card.number} ${c.card.name}`, seriesId: series._id,
    }, { changes: [{ field: 'basePriceEur', from: c.from, to: c.to }] });
  }
  res.json({ updated: changed.length });
}));

/** Historique d'une série : la série et ses cartes, qui a fait quoi et quand. */
router.get('/:id/history', asyncRoute(async (req, res) => {
  const series = await loadSeries(req.params.id);
  const page = pagination(req.query, { defaultLimit: 30, maxLimit: 100 });
  const filter = { 'target.seriesId': series._id };
  const [data, total] = await Promise.all([
    col.auditLogs().find(filter).sort({ at: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.auditLogs().countDocuments(filter),
  ]);
  res.json({ data, meta: pageMeta(page, total) });
}));

export default router;
