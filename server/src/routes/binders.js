import { readFile } from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import { col } from '../db.js';
import { BINDER_THEMES, HttpError, asyncRoute, clampInt, normalize } from '../lib.js';
import {
  categoriesById, loadVisibleSeries, userStateOf, visibleSeriesFilter,
} from '../access.js';
import { absoluteImagePath } from '../images.js';
import { importSeries } from '../import.js';
import { importCollectionEntries, printingsOf } from '../collection-io.js';
import { USER_SERIES_DEFAULTS, refreshUserSeriesStats, seriesMirror } from '../user-stats.js';
import { invalidateStats } from '../cache.js';
import { binderLimitMessage, binderRoom } from '../binder-quota.js';

/**
 * Classeurs : une série telle qu'un collectionneur l'a remplie.
 *
 * Format `kibotos-binder/1` :
 *   series    → la série visée (catégorie, code, langue, nom)
 *   settings  → réglages du collectionneur (surnom, nombre de fois, noms des
 *               niveaux, pochettes, couleur, objectif, notes, suivi)
 *   cards     → cartes possédées, avec leurs exemplaires datés
 *   definition → la série entière, **seulement si elle est privée** : un autre
 *               compte (ou le même, ailleurs) peut la recréer à l'import.
 *
 * Un classeur d'une série du catalogue ne transporte que des références :
 * il se recharge sur toute installation qui publie la même série.
 */
const router = express.Router();

export const BINDER_FORMAT = 'kibotos-binder/1';

async function imageAsBase64(rel) {
  const abs = absoluteImagePath(rel);
  if (!abs) return null;
  try {
    const buf = await readFile(abs);
    const ext = path.extname(abs).toLowerCase();
    const mime = { '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif' }[ext] ?? 'image/jpeg';
    return `data:${mime};base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

/** Construit le classeur d'une série pour ce collectionneur. */
export async function buildBinder(user, seriesId, { images = false } = {}) {
  const series = await loadVisibleSeries(seriesId, user);
  const state = await userStateOf(user._id, series._id);
  const categories = await categoriesById();
  const category = categories.get(String(series.categoryId));

  const items = await col.items()
    .find({ userId: user._id, seriesId: series._id })
    .sort({ 'card.index': 1 })
    .toArray();
  const favorites = await col.favorites().find({ userId: user._id }, { projection: { name: 1 } }).toArray();
  const favName = new Map(favorites.map((f) => [String(f._id), f.name]));

  const out = {
    format: BINDER_FORMAT,
    exportedAt: new Date().toISOString(),
    series: {
      category: category?.slug ?? null,
      setNumber: series.setNumber,
      language: series.language,
      code: series.code,
      name: series.name,
      totalCards: series.totalCards ?? 0,
      private: !!series.ownerId,
    },
    settings: {
      tracked: !!state?.tracked,
      alias: state?.alias ?? null,
      runs: state?.runs ?? 1,
      runLabels: state?.runLabels ?? {},
      binder: state?.binder ?? null,
      theme: state?.theme ?? null,
      goal: state?.goal ?? null,
      starred: state?.starred ?? [],
      notes: state?.notes ?? null,
    },
    cards: items.map((it) => ({
      ref: it.card?.number ?? null,
      index: it.card?.index ?? null,
      name: it.card?.name ?? null,
      quantity: it.quantity,
      acquiredAt: (it.copies ?? []).map((c) => c.acquiredAt),
      notes: (it.copies ?? []).map((c) => c.note ?? null),
      ...printingsOf(it.copies),
      tags: it.tags ?? [],
      favorites: (it.favoriteIds ?? []).map((f) => favName.get(String(f))).filter(Boolean),
    })),
  };

  if (series.ownerId) {
    const cards = await col.cards().find({ seriesId: series._id }).sort({ index: 1 }).toArray();
    out.definition = {
      series: {
        setNumber: series.setNumber,
        code: series.code,
        name: series.name,
        language: series.language,
        printedTotal: series.printedTotal,
        booster: series.booster ?? null,
        goals: series.goals ?? [],
        releaseDate: series.releaseDate,
      },
      cards: await Promise.all(cards.map(async (c) => ({
        index: c.index,
        number: c.number,
        name: c.name,
        rarity: c.rarity,
        illustrator: c.illustrator,
        // Prix source : la majoration se réapplique à l'import.
        priceEur: c.basePriceEur ?? null,
        versions: c.versions ?? [],
        ...(images && c.image ? { imageBase64: await imageAsBase64(c.image) } : {}),
      }))),
    };
  }
  return { binder: out, series };
}

router.get('/:seriesId/export', asyncRoute(async (req, res) => {
  const images = req.query.images === '1' || req.query.images === 'base64';
  const { binder, series } = await buildBinder(req.user, req.params.seriesId, { images });
  const name = `classeur-${series.setNumber}-${normalize(series.name).replace(/[^a-z0-9]+/g, '-')}`.slice(0, 80);
  res.setHeader('Content-Disposition', `attachment; filename="${name}.json"`);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.send(JSON.stringify(binder, null, 2));
}));

/** Contrôle strict : on refuse en bloc, avant toute écriture. */
export function validateBinder(payload) {
  const errors = [];
  if (!payload || typeof payload !== 'object') throw new HttpError(400, 'Fichier vide ou illisible');
  if (payload.format !== BINDER_FORMAT) {
    throw new HttpError(400, `Ce fichier n'est pas un classeur Kibôtos (« format »: « ${BINDER_FORMAT} » attendu)`);
  }
  const s = payload.series;
  if (!s || typeof s !== 'object') errors.push('« series » manquant');
  else if (!s.setNumber) errors.push('series.setNumber manquant');
  if (!Array.isArray(payload.cards)) errors.push('« cards » doit être une liste');
  else {
    if (payload.cards.length > 5000) errors.push('5000 cartes au plus');
    payload.cards.forEach((c, i) => {
      if (!c || (!c.ref && !Number.isInteger(c.index))) errors.push(`carte ${i + 1} : « ref » ou « index » requis`);
      const q = Number(c?.quantity);
      if (!Number.isInteger(q) || q < 1 || q > 999) errors.push(`carte ${i + 1} : quantité entière de 1 à 999 attendue`);
    });
  }
  if (errors.length) {
    const err = new HttpError(400, 'Classeur refusé : rien n\'a été écrit');
    err.details = errors;
    throw err;
  }
}

/**
 * Charge un classeur.
 *
 * - la série est cherchée parmi celles que le compte voit (catalogue, puis
 *   ses séries privées) ; une série privée absente est **recréée** depuis
 *   `definition` ;
 * - `mode=merge` (par défaut) amène chaque carte **au moins** à la quantité du
 *   classeur : recharger deux fois le même fichier ne double rien ;
 * - `mode=add` ajoute les exemplaires du classeur à ceux déjà détenus.
 */
router.post('/import', asyncRoute(async (req, res) => {
  const payload = req.body?.binder ?? req.body;
  validateBinder(payload);
  const mode = req.body?.mode === 'add' || req.query.mode === 'add' ? 'add' : 'merge';
  const user = req.user;

  const categories = await categoriesById();
  const bySlug = new Map([...categories.values()].filter((c) => c.status === 'published').map((c) => [c.slug, c]));
  const category = bySlug.get(payload.series.category)
    ?? (req.scope.categoryId ? categories.get(String(req.scope.categoryId)) : null);

  const setNumber = String(payload.series.setNumber);
  const language = String(payload.series.language ?? 'FR').toUpperCase();
  const filter = { $and: [visibleSeriesFilter(user._id), { setNumber, language }] };
  if (category) filter.categoryId = category._id;
  const candidates = await col.series().find(filter).limit(5).toArray();
  // Le catalogue d'abord, puis la série privée du compte.
  let series = candidates.find((s) => !s.ownerId) ?? candidates.find((s) => String(s.ownerId) === String(user._id));
  let created = false;

  if (!series) {
    if (!payload.definition) {
      throw new HttpError(404, `La série « ${payload.series.name ?? setNumber} » n'existe pas ici, et le classeur ne contient pas sa définition`);
    }
    if (!category || category.status !== 'published') {
      throw new HttpError(400, 'Choisissez une catégorie pour recréer cette série privée');
    }
    const result = await importSeries(payload.definition, null, 'merge', {
      ownerId: user._id,
      categoryId: category._id,
      actor: user,
    });
    series = result.series;
    created = true;
  }

  // Quantités à apporter, selon le mode.
  const cards = await col.cards().find({ seriesId: series._id }, { projection: { _id: 1, index: 1, number: 1 } }).toArray();
  const byIndex = new Map(cards.map((c) => [c.index, c]));
  const byNumber = new Map(cards.map((c) => [normalize(c.number), c]));
  const owned = new Map((await col.items()
    .find({ userId: user._id, seriesId: series._id }, { projection: { cardId: 1, quantity: 1 } })
    .toArray()).map((i) => [String(i.cardId), i.quantity]));

  const entries = [];
  const unknown = [];
  for (const c of payload.cards) {
    const card = (Number.isInteger(c.index) ? byIndex.get(c.index) : null) ?? byNumber.get(normalize(c.ref ?? ''));
    if (!card) { unknown.push(c.ref ?? `n° ${c.index}`); continue; }
    const have = owned.get(String(card._id)) ?? 0;
    const want = mode === 'add' ? c.quantity : Math.max(0, c.quantity - have);
    if (!want) continue;
    // Les dates les plus récentes du classeur vont aux exemplaires qu'on ajoute.
    const dates = Array.isArray(c.acquiredAt) ? c.acquiredAt.slice(-want) : [];
    entries.push({
      ref: card.number,
      setNumber,
      quantity: want,
      acquiredAt: dates,
      notes: Array.isArray(c.notes) ? c.notes.slice(-want) : [],
      versions: Array.isArray(c.versions) ? c.versions.slice(-want) : [],
      tags: Array.isArray(c.tags) ? c.tags.map(String).slice(0, 20) : [],
      favorites: Array.isArray(c.favorites) ? c.favorites.map(String).slice(0, 20) : [],
    });
  }

  const favorites = [...new Set(entries.flatMap((e) => e.favorites))].map((name) => ({ name }));
  const result = entries.length
    ? await importCollectionEntries(entries, {
      user,
      mode: 'merge',
      categoryId: series.categoryId,
      seriesId: series._id,
      defaultSet: setNumber,
      favorites,
      batchNote: `Classeur « ${series.name} »`,
    })
    : { added: 0, copies: 0, unknown: [] };

  // Réglages : ceux que le classeur précise remplacent ceux en place.
  const st = payload.settings ?? {};
  const now = new Date();
  const set = {
    ...seriesMirror(series),
    tracked: st.tracked !== false,
    updatedAt: now,
  };
  if (st.alias) set.alias = String(st.alias).slice(0, 80);
  if (st.runs) set.runs = clampInt(st.runs, 1, 20, 1);
  // Les cartes entrent toujours ; le suivi, seulement si les classeurs du compte le permettent.
  let warning = null;
  if (set.tracked) {
    const room = await binderRoom(user, series._id, { tracked: true, runs: set.runs });
    if (!room.ok) { set.tracked = false; warning = binderLimitMessage(room); }
  }
  if (st.runLabels && typeof st.runLabels === 'object') {
    set.runLabels = Object.fromEntries(Object.entries(st.runLabels)
      .filter(([k, v]) => /^\d{1,2}$/.test(k) && typeof v === 'string')
      .map(([k, v]) => [k, v.slice(0, 40)]));
  }
  if (st.binder && typeof st.binder === 'object') {
    set.binder = {
      rows: clampInt(st.binder.rows, 1, 6, 3),
      cols: clampInt(st.binder.cols, 1, 6, 3),
      spread: st.binder.spread === 1 ? 1 : 2,
      ...(typeof st.binder.transparent === 'boolean' ? { transparent: st.binder.transparent } : {}),
      ...(typeof st.binder.showEmpty === 'boolean' ? { showEmpty: st.binder.showEmpty } : {}),
      ...(typeof st.binder.markComplete === 'boolean' ? { markComplete: st.binder.markComplete } : {}),
    };
  }
  if (st.theme && BINDER_THEMES.includes(st.theme)) set.theme = st.theme;
  if ((series.goals ?? []).some((g) => g.key === st.goal)) set.goal = st.goal;
  if (Array.isArray(st.starred)) {
    set.starred = [...new Set(st.starred.filter((n) => Number.isInteger(n) && n >= 1 && n <= 20))].sort((a, b) => a - b);
  }
  if (st.notes) set.notes = String(st.notes).slice(0, 2000);
  if (set.tracked) set.trackedAt = now;

  const onInsert = Object.fromEntries(Object.entries(USER_SERIES_DEFAULTS).filter(([k]) => !(k in set)));
  await col.userSeries().updateOne(
    { userId: user._id, seriesId: series._id },
    { $set: set, $setOnInsert: { ...onInsert, createdAt: now } },
    { upsert: true },
  );
  await refreshUserSeriesStats(user._id, series._id);
  invalidateStats(user._id);

  res.status(201).json({
    seriesId: series._id,
    seriesName: series.name,
    createdSeries: created,
    mode,
    cards: result.added,
    copies: result.copies,
    unknown: [...unknown, ...(result.unknown ?? [])],
    tracked: set.tracked,
    ...(warning ? { warning } : {}),
  });
}));

export default router;
