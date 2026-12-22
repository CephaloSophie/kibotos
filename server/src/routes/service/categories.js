import express from 'express';
import { col } from '../../db.js';
import { HttpError, asyncRoute, slugify } from '../../lib.js';
import { actorOf, audit, diff } from '../../audit.js';
import { can } from '../../auth/roles.js';
import { forgetCategories } from '../../access.js';
import {
  STATUS_LABELS, loadTarget, publishDirectly, submitForReview, withdrawReview,
} from '../../workflow.js';

const router = express.Router();

/**
 * Catégories : le niveau au-dessus des séries (Pokémon, One Piece, Dragon
 * Ball, football…). Un super administrateur les crée et les publie
 * directement ; un contributeur ou un administrateur peut en proposer une,
 * qu'un super administrateur valide.
 */

function rightsOn(user, category) {
  const isAuthor = String(category.createdBy?._id ?? '') === String(user._id);
  const manage = can(user, 'category.manage');
  return {
    edit: manage || (isAuthor && ['draft', 'rejected'].includes(category.status)),
    submit: ['draft', 'rejected'].includes(category.status) && (isAuthor || manage),
    withdraw: category.status === 'pending' && (isAuthor || manage),
    publish: manage && category.status !== 'published',
    delete: manage || (isAuthor && category.status !== 'published'),
  };
}

const COLOR_RX = /^#[0-9a-f]{6}$/i;

function readFields(body, current = {}) {
  const next = {};
  if (body.name !== undefined) {
    next.name = String(body.name).trim().slice(0, 60);
    if (!next.name) throw new HttpError(400, 'Donnez un nom à la catégorie');
  }
  if (body.slug !== undefined || (next.name && !current.slug)) {
    next.slug = slugify(body.slug || next.name);
    if (!next.slug) throw new HttpError(400, 'Identifiant de catégorie invalide');
  }
  if (body.description !== undefined) next.description = String(body.description ?? '').trim().slice(0, 300) || null;
  // Qui édite ces cartes : The Pokémon Company, Konami, Panini, Topps…
  if (body.publisher !== undefined) next.publisher = String(body.publisher ?? '').trim().slice(0, 60) || null;
  if (body.icon !== undefined) next.icon = String(body.icon ?? '').trim().slice(0, 8) || null;
  if (body.color !== undefined) {
    if (body.color && !COLOR_RX.test(body.color)) throw new HttpError(400, 'Couleur attendue au format #rrggbb');
    next.color = body.color || null;
  }
  if (body.order !== undefined) next.order = Math.max(0, Math.min(9999, Number.parseInt(body.order, 10) || 0));
  return next;
}

/** Suiveurs par catégorie : comptés sur leur index, gardés une minute. */
const FOLLOWERS_MS = 60_000;
let followers = { at: 0, key: '', by: new Map() };

async function followersByCategory(ids) {
  const key = ids.join();
  if (followers.key === key && Date.now() - followers.at < FOLLOWERS_MS) return followers.by;
  const counts = await Promise.all(ids.map((id) => col.users().countDocuments({ categoryIds: id })));
  followers = { at: Date.now(), key, by: new Map(ids.map((id, i) => [String(id), counts[i]])) };
  return followers.by;
}

router.get('/', asyncRoute(async (req, res) => {
  const filter = {};
  if (STATUS_LABELS[req.query.status]) filter.status = req.query.status;
  const [categories, counts] = await Promise.all([
    col.categories().find(filter).sort({ order: 1, name: 1 }).limit(500).toArray(),
    col.series().aggregate([
      { $match: { ownerId: null } },
      { $group: { _id: { c: '$categoryId', s: '$status' }, n: { $sum: 1 } } },
    ]).toArray(),
  ]);
  const followersBy = await followersByCategory(categories.map((c) => c._id));

  res.json({
    data: categories.map((c) => {
      const mine = counts.filter((x) => String(x._id.c) === String(c._id));
      return {
        ...c,
        statusLabel: STATUS_LABELS[c.status] ?? c.status,
        series: Object.fromEntries(mine.map((x) => [x._id.s, x.n])),
        seriesTotal: mine.reduce((n, x) => n + x.n, 0),
        followers: followersBy.get(String(c._id)) ?? 0,
        rights: rightsOn(req.user, c),
      };
    }),
  });
}));

router.post('/', asyncRoute(async (req, res) => {
  if (!can(req.user, 'category.propose')) throw new HttpError(403, 'Droits insuffisants');
  const fields = readFields(req.body ?? {});
  if (!fields.name) throw new HttpError(400, 'Donnez un nom à la catégorie');
  if (await col.categories().findOne({ slug: fields.slug }, { projection: { _id: 1 } })) {
    throw new HttpError(409, `Une catégorie « ${fields.slug} » existe déjà`);
  }

  const now = new Date();
  const signature = actorOf(req.user);
  const direct = can(req.user, 'category.manage') && req.body?.publish !== false;
  const doc = {
    description: null, publisher: null, icon: null, color: null, order: 100,
    ...fields,
    status: direct ? 'published' : 'draft',
    createdAt: now,
    updatedAt: now,
    createdBy: signature,
    updatedBy: signature,
    ...(direct ? { publishedAt: now, publishedBy: signature } : {}),
  };
  const { insertedId } = await col.categories().insertOne(doc);
  forgetCategories();
  await audit(req.user, direct ? 'category.publish' : 'category.create', { type: 'category', id: insertedId, label: doc.name });

  // Une proposition part en validation dans la foulée si un validateur est donné.
  if (!direct && req.body?.assignedTo) {
    await submitForReview(req.user, 'category', insertedId, { assignedTo: req.body.assignedTo, message: req.body.message });
  }
  const fresh = await col.categories().findOne({ _id: insertedId });
  res.status(201).json({ ...fresh, rights: rightsOn(req.user, fresh) });
}));

router.patch('/:id', asyncRoute(async (req, res) => {
  const category = await loadTarget('category', req.params.id);
  if (!rightsOn(req.user, category).edit) throw new HttpError(403, 'Vous ne pouvez pas modifier cette catégorie');
  const next = readFields(req.body ?? {}, category);
  if (next.slug && next.slug !== category.slug
    && await col.categories().findOne({ slug: next.slug, _id: { $ne: category._id } }, { projection: { _id: 1 } })) {
    throw new HttpError(409, `Une catégorie « ${next.slug} » existe déjà`);
  }
  const changes = diff(category, { ...category, ...next }, ['name', 'slug', 'publisher', 'description', 'icon', 'color', 'order']);
  if (!changes.length) return res.json({ ...category, rights: rightsOn(req.user, category) });

  await col.categories().updateOne({ _id: category._id }, {
    $set: { ...next, updatedAt: new Date(), updatedBy: actorOf(req.user) },
  });
  forgetCategories();
  await audit(req.user, 'category.update', { type: 'category', id: category._id, label: next.name ?? category.name }, { changes });
  const fresh = await col.categories().findOne({ _id: category._id });
  res.json({ ...fresh, rights: rightsOn(req.user, fresh) });
}));

router.delete('/:id', asyncRoute(async (req, res) => {
  const category = await loadTarget('category', req.params.id);
  if (!rightsOn(req.user, category).delete) throw new HttpError(403, 'Vous ne pouvez pas supprimer cette catégorie');
  const series = await col.series().countDocuments({ categoryId: category._id });
  if (series) throw new HttpError(409, `${series} série(s) sont rangées dans cette catégorie : déplacez-les d'abord`);

  await col.categories().deleteOne({ _id: category._id });
  await col.users().updateMany({ categoryIds: category._id }, { $pull: { categoryIds: category._id } });
  await col.users().updateMany({ activeCategoryId: category._id }, { $set: { activeCategoryId: null } });
  await col.reviews().updateMany(
    { type: 'category', targetId: category._id, status: 'pending' },
    { $set: { status: 'withdrawn', decidedAt: new Date(), decidedBy: actorOf(req.user) } },
  );
  forgetCategories();
  await audit(req.user, 'category.delete', { type: 'category', id: category._id, label: category.name });
  res.json({ deleted: true });
}));

router.post('/:id/submit', asyncRoute(async (req, res) => {
  const review = await submitForReview(req.user, 'category', req.params.id, {
    assignedTo: req.body?.assignedTo, message: req.body?.message,
  });
  res.status(201).json(review);
}));

router.post('/:id/withdraw', asyncRoute(async (req, res) => {
  await withdrawReview(req.user, 'category', req.params.id);
  res.json({ ok: true });
}));

router.post('/:id/publish', asyncRoute(async (req, res) => {
  await publishDirectly(req.user, 'category', req.params.id);
  forgetCategories();
  res.json({ ok: true });
}));

export default router;
