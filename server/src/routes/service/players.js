import express from 'express';
import { col } from '../../db.js';
import { HttpError, asyncRoute, escapeRegex, normalize, oid, pageMeta, pagination } from '../../lib.js';
import { actorOf, audit, diff } from '../../audit.js';
import { hashPassword, passwordProblem } from '../../auth/passwords.js';
import { forgetUser, revokeUserSessions } from '../../auth/sessions.js';
import { createUser, normalizeUsername, publicUser } from '../../users.js';
import { binderLimits, bindersUsedBy, parseBinderQuota } from '../../binder-quota.js';
import { current } from '../../economy/publication.js';
import { effectOf } from '../../economy/shop.js';
import { scanState } from '../../economy/scans.js';
import { isVip, parseOpId, runOperation, walletOf } from '../../economy/wallet.js';

/**
 * Les joueurs, pour le back-office. L'équipe n'est plus ici : elle a ses
 * comptes dans le back-office, et tout compte créé d'ici est collectionneur.
 */
const router = express.Router();

/** Au-delà, un total exact coûterait un parcours complet pour un chiffre que personne ne lit. */
const COUNT_MAX = 10_000;

async function loadPlayer(id) {
  const user = await col.users().findOne({ _id: oid(id, 'compte') }, { projection: { passwordHash: 0 } });
  if (!user) throw new HttpError(404, 'Compte introuvable');
  return user;
}

/** Taille des collections d'une page de comptes, sur les compteurs déjà tenus par série. */
async function sizesOf(ids) {
  if (!ids.length) return new Map();
  const rows = await col.userSeries().aggregate([
    { $match: { userId: { $in: ids } } },
    { $group: { _id: '$userId', cards: { $sum: '$stats.ownedDistinct' }, copies: { $sum: '$stats.ownedQty' } } },
  ]).toArray();
  return new Map(rows.map((r) => [String(r._id), r]));
}

router.get('/', asyncRoute(async (req, res) => {
  const page = pagination(req.query, { defaultLimit: 25, maxLimit: 100 });
  const filter = {};
  const q = String(req.query.q ?? '').trim();
  if (q) {
    // Début de nom, d'identifiant ou d'adresse : trois index, jamais tous les comptes.
    const start = (value) => new RegExp(`^${escapeRegex(value)}`);
    filter.$or = [
      { username: start(q.toLowerCase()) }, { email: start(q.toLowerCase()) }, { searchName: start(normalize(q)) },
    ];
  }
  if (['active', 'disabled'].includes(req.query.status)) filter.status = req.query.status;

  const [users, total] = await Promise.all([
    col.users().find(filter, { projection: { passwordHash: 0 } })
      .sort({ createdAt: -1, _id: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.users().countDocuments(filter, { limit: COUNT_MAX }),
  ]);
  const ids = users.map((u) => u._id);
  const [sizes, usedBy, wallets] = await Promise.all([
    sizesOf(ids),
    bindersUsedBy(ids),
    col.wallets().find({ userId: { $in: ids } }, { projection: { userId: 1, diamonds: 1, vipUntil: 1 } }).toArray(),
  ]);
  const walletBy = new Map(wallets.map((w) => [String(w.userId), w]));

  res.json({
    data: users.map((u) => {
      const key = String(u._id);
      const wallet = walletBy.get(key);
      return {
        ...publicUser(u),
        cards: sizes.get(key)?.cards ?? 0,
        copies: sizes.get(key)?.copies ?? 0,
        bindersUsed: usedBy.get(key) ?? 0,
        diamonds: wallet?.diamonds ?? 0,
        vipUntil: isVip(wallet) ? wallet.vipUntil : null,
      };
    }),
    meta: { ...pageMeta(page, total), capped: total >= COUNT_MAX },
  });
}));

/** Un compte par son identifiant exact : pour donner à un membre de l'équipe le même `_id`. */
router.get('/by-username/:username', asyncRoute(async (req, res) => {
  const user = await col.users().findOne({ username: normalizeUsername(req.params.username) }, { projection: { passwordHash: 0 } });
  if (!user) throw new HttpError(404, 'Compte introuvable');
  res.json(publicUser(user));
}));

router.post('/', asyncRoute(async (req, res) => {
  const user = await createUser({
    username: req.body?.username,
    password: req.body?.password,
    displayName: req.body?.displayName,
    email: req.body?.email,
    role: 'user',
  });
  await audit(req.user, 'user.create', { type: 'user', id: user._id, label: user.username });
  res.status(201).json(publicUser(user));
}));

router.get('/:id', asyncRoute(async (req, res) => {
  const user = await loadPlayer(req.params.id);
  const wallet = await walletOf(user._id);
  const [sizes, binders, scans] = await Promise.all([
    sizesOf([user._id]), binderLimits(user), scanState(user._id, wallet),
  ]);
  const size = sizes.get(String(user._id));
  res.json({
    ...publicUser(user),
    cards: size?.cards ?? 0,
    copies: size?.copies ?? 0,
    binders,
    scans,
    wallet: {
      diamonds: wallet.diamonds,
      vipUntil: isVip(wallet) ? wallet.vipUntil : null,
      scanCredits: wallet.scanCredits,
      streak: wallet.streak,
      lastDailyDay: wallet.lastDailyDay,
      binders: wallet.binders,
    },
  });
}));

router.patch('/:id', asyncRoute(async (req, res) => {
  const user = await loadPlayer(req.params.id);
  const next = {};
  if (req.body?.status !== undefined) {
    if (!['active', 'disabled'].includes(req.body.status)) throw new HttpError(400, 'Statut inconnu');
    next.status = req.body.status;
  }
  if (req.body?.displayName !== undefined) {
    next.displayName = String(req.body.displayName ?? '').trim().slice(0, 60) || user.username;
    next.searchName = normalize(next.displayName);
  }
  // Limite de classeurs du compte ; null le rend à la limite générale. Rien n'est retiré
  // à un compte qui la dépasse déjà : il ne peut simplement plus en ajouter.
  if (req.body?.maxBinders !== undefined) next.maxBinders = parseBinderQuota(req.body.maxBinders, { allowNull: true });

  const changes = diff(user, { ...user, ...next }, ['status', 'displayName', 'maxBinders']);
  if (!changes.length) return res.json(publicUser(user));

  await col.users().updateOne({ _id: user._id }, { $set: { ...next, updatedAt: new Date() } });
  // Un compte désactivé est déconnecté partout, tout de suite.
  if (next.status === 'disabled') await revokeUserSessions(user._id);
  forgetUser(user._id);
  await audit(req.user, 'user.update', { type: 'user', id: user._id, label: user.username }, { changes });
  return res.json(publicUser(await loadPlayer(req.params.id)));
}));

/** Nouveau mot de passe, fixé par l'équipe ; le compte est déconnecté partout. */
router.post('/:id/password', asyncRoute(async (req, res) => {
  const user = await loadPlayer(req.params.id);
  const problem = passwordProblem(req.body?.password, user.username);
  if (problem) throw new HttpError(400, problem);
  const now = new Date();
  await col.users().updateOne({ _id: user._id }, {
    $set: { passwordHash: await hashPassword(req.body.password), passwordChangedAt: now, updatedAt: now },
  });
  await revokeUserSessions(user._id);
  await audit(req.user, 'user.password', { type: 'user', id: user._id, label: user.username });
  res.json({ ok: true });
}));

/* -------------------------------------------------------- portefeuille */

const wholeNumber = (raw, min, max, label) => {
  const n = raw === undefined || raw === null || raw === '' ? 0 : Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(400, `${label} : un entier de ${min} à ${max}`);
  return n;
};

/**
 * Don de l'équipe : diamants (négatifs pour une correction), jours VIP, scans,
 * un classeur. Même chemin et même `opId` que les achats : un nouvel essai du
 * back-office après une coupure ne donne pas deux fois.
 */
router.post('/:id/grants', asyncRoute(async (req, res) => {
  const user = await loadPlayer(req.params.id);
  const b = req.body ?? {};
  const reason = String(b.reason ?? '').trim().slice(0, 200);
  if (!reason) throw new HttpError(400, 'Dites pourquoi : le motif reste au journal');

  const diamonds = wholeNumber(b.diamonds, -100_000, 100_000, 'Diamants');
  const vipDays = wholeNumber(b.vipDays, 0, 3650, 'Jours VIP');
  const scans = wholeNumber(b.scans, 0, 100_000, 'Scans');
  let binders = [];
  if (b.modelId) {
    const models = current()?.binderModels ?? [];
    if (!models.some((m) => m.id === String(b.modelId))) throw new HttpError(400, 'Modèle de classeur inconnu : publiez d\'abord les réglages');
    binders = effectOf([{ kind: 'BINDER', modelId: String(b.modelId), quantity: 1 }], models, 'don').binders;
  }
  if (!diamonds && !vipDays && !scans && !binders.length) throw new HttpError(400, 'Rien à donner');

  const { replayed } = await runOperation({
    userId: user._id,
    opId: parseOpId(b.opId),
    type: 'grant',
    key: `grant:${diamonds}:${vipDays}:${scans}:${b.modelId ?? ''}:${reason}`,
    label: reason,
    effect: { diamonds, vipDays, scans, binders },
    actor: actorOf(req.user),
  });
  if (!replayed) {
    await audit(req.user, 'player.grant', { type: 'user', id: user._id, label: user.username }, {
      comment: reason, meta: { diamonds, vipDays, scans, binder: binders[0]?.name ?? null },
    });
  }
  res.status(replayed ? 200 : 201).json({ ok: true, replayed });
}));

router.get('/:id/operations', asyncRoute(async (req, res) => {
  const page = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const filter = { userId: oid(req.params.id, 'compte') };
  const [data, total] = await Promise.all([
    col.walletOps().find(filter, { projection: { key: 0 } }).sort({ at: -1, _id: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.walletOps().countDocuments(filter, { limit: COUNT_MAX }),
  ]);
  res.json({ data, meta: pageMeta(page, total) });
}));

export default router;
