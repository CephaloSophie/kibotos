import express from 'express';
import { col } from '../../db.js';
import { HttpError, asyncRoute, escapeRegex, oid, pageMeta, pagination } from '../../lib.js';
import { audit, diff } from '../../audit.js';
import { ROLES, ROLE_LABELS, isRole } from '../../auth/roles.js';
import { hashPassword, passwordProblem } from '../../auth/passwords.js';
import { forgetUser, revokeUserSessions } from '../../auth/sessions.js';
import { createUser, publicUser } from '../../users.js';
import { bindersUsedBy, defaultBinderQuota, parseBinderQuota } from '../../binder-quota.js';

/**
 * Comptes : réservé au super administrateur. On ne se retire jamais à soi-même
 * ses droits, et il reste toujours au moins un super administrateur actif.
 */
const router = express.Router();

router.get('/roles', (_req, res) => {
  res.json({ data: ROLES.map((r) => ({ key: r, label: ROLE_LABELS[r] })) });
});

router.get('/', asyncRoute(async (req, res) => {
  const page = pagination(req.query, { defaultLimit: 25, maxLimit: 100 });
  const filter = {};
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q)), 'i');
    filter.$or = [{ username: rx }, { displayName: rx }, { email: rx }];
  }
  if (isRole(req.query.role)) filter.role = req.query.role;
  if (['active', 'disabled'].includes(req.query.status)) filter.status = req.query.status;

  const [users, total] = await Promise.all([
    col.users().find(filter, { projection: { passwordHash: 0 } })
      .sort({ createdAt: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.users().countDocuments(filter),
  ]);

  // Taille de chaque collection, pour savoir à qui l'on a affaire.
  const ids = users.map((u) => u._id);
  const sizes = ids.length
    ? await col.items().aggregate([
      { $match: { userId: { $in: ids } } },
      { $group: { _id: '$userId', cards: { $sum: 1 }, copies: { $sum: '$quantity' } } },
    ]).toArray()
    : [];
  const sizeBy = new Map(sizes.map((s) => [String(s._id), s]));
  // Classeurs occupés dans « Mes séries », face à la limite de chacun.
  const [usedBy, byDefault] = await Promise.all([bindersUsedBy(ids), defaultBinderQuota()]);

  res.json({
    data: users.map((u) => ({
      ...publicUser(u),
      cards: sizeBy.get(String(u._id))?.cards ?? 0,
      copies: sizeBy.get(String(u._id))?.copies ?? 0,
      binders: {
        used: usedBy.get(String(u._id)) ?? 0,
        max: Number.isInteger(u.maxBinders) ? u.maxBinders : byDefault,
        custom: Number.isInteger(u.maxBinders),
      },
    })),
    meta: { ...pageMeta(page, total), defaultMaxBinders: byDefault },
  });
}));

router.post('/', asyncRoute(async (req, res) => {
  const user = await createUser({
    username: req.body?.username,
    password: req.body?.password,
    displayName: req.body?.displayName,
    email: req.body?.email,
    role: req.body?.role ?? 'user',
  });
  await audit(req.user, 'user.create', { type: 'user', id: user._id, label: user.username }, {
    meta: { role: user.role },
  });
  res.status(201).json(publicUser(user));
}));

async function activeSuperadmins(exceptId) {
  return col.users().countDocuments({ role: 'superadmin', status: 'active', _id: { $ne: exceptId } });
}

router.patch('/:id', asyncRoute(async (req, res) => {
  const _id = oid(req.params.id, 'compte');
  const user = await col.users().findOne({ _id });
  if (!user) throw new HttpError(404, 'Compte introuvable');
  const self = String(_id) === String(req.user._id);

  const next = {};
  if (req.body.role !== undefined) {
    if (!isRole(req.body.role)) throw new HttpError(400, 'Rôle inconnu');
    if (self && req.body.role !== user.role) throw new HttpError(400, 'Vous ne pouvez pas changer votre propre rôle');
    next.role = req.body.role;
  }
  if (req.body.status !== undefined) {
    if (!['active', 'disabled'].includes(req.body.status)) throw new HttpError(400, 'Statut inconnu');
    if (self && req.body.status !== 'active') throw new HttpError(400, 'Vous ne pouvez pas désactiver votre propre compte');
    next.status = req.body.status;
  }
  if (req.body.displayName !== undefined) {
    next.displayName = String(req.body.displayName ?? '').trim().slice(0, 60) || user.username;
  }
  // Limite de classeurs du compte ; null le rend à la limite par défaut. Rien n'est retiré
  // à un compte qui la dépasse déjà : il ne peut simplement plus en ajouter.
  if (req.body.maxBinders !== undefined) next.maxBinders = parseBinderQuota(req.body.maxBinders, { allowNull: true });

  const losesSuperadmin = user.role === 'superadmin' && user.status === 'active'
    && ((next.role && next.role !== 'superadmin') || next.status === 'disabled');
  if (losesSuperadmin && !(await activeSuperadmins(_id))) {
    throw new HttpError(400, 'Il doit rester au moins un super administrateur actif');
  }

  const changes = diff(user, { ...user, ...next }, ['role', 'status', 'displayName', 'maxBinders']);
  if (!changes.length) return res.json(publicUser(user));

  await col.users().updateOne({ _id }, { $set: { ...next, updatedAt: new Date() } });
  // Un compte désactivé est déconnecté partout, tout de suite.
  if (next.status === 'disabled') await revokeUserSessions(_id);
  forgetUser(_id);

  await audit(req.user, 'user.update', { type: 'user', id: _id, label: user.username }, { changes });
  res.json(publicUser(await col.users().findOne({ _id })));
}));

/** Nouveau mot de passe, fixé par le super administrateur ; le compte est déconnecté partout. */
router.post('/:id/password', asyncRoute(async (req, res) => {
  const _id = oid(req.params.id, 'compte');
  const user = await col.users().findOne({ _id });
  if (!user) throw new HttpError(404, 'Compte introuvable');
  const problem = passwordProblem(req.body?.password, user.username);
  if (problem) throw new HttpError(400, problem);

  const now = new Date();
  await col.users().updateOne({ _id }, {
    $set: { passwordHash: await hashPassword(req.body.password), passwordChangedAt: now, updatedAt: now },
  });
  await revokeUserSessions(_id);
  await audit(req.user, 'user.password', { type: 'user', id: _id, label: user.username });
  res.json({ ok: true });
}));

export default router;
