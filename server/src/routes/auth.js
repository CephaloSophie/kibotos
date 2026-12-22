import express from 'express';
import { config } from '../config.js';
import { col } from '../db.js';
import { HttpError, asyncRoute, normalize, oid } from '../lib.js';
import { giveWelcome } from '../economy/rewards.js';
import { hashPassword, needsRehash, passwordProblem, verifyDecoy, verifyPassword } from '../auth/passwords.js';
import { createSession, forgetUser, revokeSession, revokeUserSessions } from '../auth/sessions.js';
import { requireAuth, sessionCookie } from '../auth/middleware.js';
import { rateLimiter } from '../security.js';
import { createUser, normalizeUsername, publicUser } from '../users.js';

const router = express.Router();

const clientIp = (req) => req.ip ?? req.socket?.remoteAddress ?? 'inconnue';

/*
 * Tentatives de connexion : par adresse ET par identifiant visé. Une attaque
 * répartie sur plusieurs adresses contre un même compte est freinée aussi.
 */
const loginLimiter = rateLimiter({
  windowMs: config.loginWindowMs(),
  max: config.loginMaxAttempts(),
  key: (req) => `${clientIp(req)}|${normalizeUsername(req.body?.username)}`,
  message: 'Trop de tentatives de connexion. Patientez quelques minutes avant de réessayer.',
});

const signupLimiter = rateLimiter({
  windowMs: 60 * 60_000,
  max: 10,
  key: (req) => clientIp(req),
  message: 'Trop de créations de compte depuis cette adresse. Réessayez plus tard.',
});

/** Le client mobile reçoit son jeton dans la réponse ; le navigateur, un cookie httpOnly. */
const wantsToken = (req) => req.body?.client === 'mobile' || req.headers['x-kibotos-client'] === 'mobile';

async function openSession(req, res, user) {
  const mobile = wantsToken(req);
  const { token } = await createSession(user, {
    client: mobile ? 'mobile' : 'web',
    userAgent: req.headers['user-agent'],
    ip: clientIp(req),
  });
  await col.users().updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
  if (!mobile) res.setHeader('Set-Cookie', sessionCookie(token));
  return mobile ? { token } : {};
}

/** Ce que l'écran de connexion doit savoir avant toute session. */
router.get('/config', asyncRoute(async (_req, res) => {
  const users = await col.users().estimatedDocumentCount();
  res.json({ signupOpen: config.signupOpen(), needsSetup: users === 0 });
}));

router.post('/login', loginLimiter, asyncRoute(async (req, res) => {
  const username = normalizeUsername(req.body?.username);
  const password = String(req.body?.password ?? '');
  if (!username || !password) throw new HttpError(400, 'Identifiant et mot de passe requis');

  const user = await col.users().findOne({ username });
  const ok = user ? await verifyPassword(password, user.passwordHash) : await verifyDecoy(password);
  // Un seul message pour les deux cas : on ne dit pas quels comptes existent.
  if (!ok) throw new HttpError(401, 'Identifiant ou mot de passe incorrect');
  if (user.status !== 'active') throw new HttpError(403, 'Ce compte est désactivé. Contactez un administrateur.');

  if (needsRehash(user.passwordHash)) {
    await col.users().updateOne({ _id: user._id }, { $set: { passwordHash: await hashPassword(password) } });
  }

  loginLimiter.reset(req);
  const extra = await openSession(req, res, user);
  res.json({ user: publicUser(user), ...extra });
}));

router.post('/register', signupLimiter, asyncRoute(async (req, res) => {
  if (!config.signupOpen()) throw new HttpError(403, 'Les inscriptions sont fermées : demandez un compte à un administrateur');
  const user = await createUser({
    username: req.body?.username,
    password: req.body?.password,
    displayName: req.body?.displayName,
    email: req.body?.email,
    role: 'user',
  });
  // Un cadeau manqué ne doit pas faire échouer une inscription déjà enregistrée.
  await giveWelcome(user._id).catch((err) => console.error('[bienvenue]', err));
  const extra = await openSession(req, res, user);
  res.status(201).json({ user: publicUser(user), ...extra });
}));

router.post('/logout', asyncRoute(async (req, res) => {
  if (req.session) await revokeSession(req.session._id);
  res.setHeader('Set-Cookie', sessionCookie(null));
  res.json({ ok: true });
}));

/* ------------------------------------------------------ compte connecté */

router.use(requireAuth);

router.get('/me', (req, res) => {
  res.json({ user: publicUser(req.user) });
});

/**
 * Profil et préférences : nom affiché, e-mail, catégories suivies, catégorie
 * active. Les catégories proposées sont celles publiées par l'administration.
 */
router.patch('/me', asyncRoute(async (req, res) => {
  const set = { updatedAt: new Date() };

  if (req.body.displayName !== undefined) {
    const name = String(req.body.displayName ?? '').trim().slice(0, 60);
    if (!name) throw new HttpError(400, 'Le nom affiché ne peut pas être vide');
    set.displayName = name;
    set.searchName = normalize(name);
  }

  if (req.body.email !== undefined) {
    const email = String(req.body.email ?? '').trim().toLowerCase();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Adresse e-mail invalide');
    set.email = email || null;
  }

  let categoryIds = req.user.categoryIds ?? [];
  if (req.body.categoryIds !== undefined) {
    if (!Array.isArray(req.body.categoryIds)) throw new HttpError(400, '« categoryIds » doit être une liste');
    const wanted = [...new Set(req.body.categoryIds.map(String))].slice(0, 50).map((id) => oid(id, 'catégorie'));
    const found = await col.categories().find(
      { _id: { $in: wanted }, status: 'published' },
      { projection: { _id: 1 } },
    ).toArray();
    const known = new Set(found.map((c) => String(c._id)));
    categoryIds = wanted.filter((id) => known.has(String(id)));
    set.categoryIds = categoryIds;
  }

  if (req.body.activeCategoryId !== undefined) {
    const raw = req.body.activeCategoryId;
    if (raw === null || raw === '' || raw === 'all') {
      set.activeCategoryId = null;
    } else {
      const id = oid(raw, 'catégorie');
      if (!categoryIds.some((c) => String(c) === String(id))) {
        throw new HttpError(400, 'Ajoutez d\'abord cette catégorie à vos collections');
      }
      set.activeCategoryId = id;
    }
  } else if (set.categoryIds && req.user.activeCategoryId
    && !categoryIds.some((c) => String(c) === String(req.user.activeCategoryId))) {
    set.activeCategoryId = categoryIds[0] ?? null;
  }

  let user;
  try {
    user = await col.users().findOneAndUpdate(
      { _id: req.user._id },
      { $set: set },
      { returnDocument: 'after', projection: { passwordHash: 0 } },
    );
  } catch (err) {
    if (err?.code === 11000) throw new HttpError(409, 'Cette adresse e-mail est déjà utilisée');
    throw err;
  }
  forgetUser(req.user._id);
  res.json({ user: publicUser(user) });
}));

/** Change le mot de passe ; les autres appareils sont déconnectés. */
router.post('/password', asyncRoute(async (req, res) => {
  const current = String(req.body?.currentPassword ?? '');
  const next = String(req.body?.newPassword ?? '');
  const full = await col.users().findOne({ _id: req.user._id });
  if (!(await verifyPassword(current, full.passwordHash))) throw new HttpError(400, 'Mot de passe actuel incorrect');
  const problem = passwordProblem(next, full.username);
  if (problem) throw new HttpError(400, problem);

  const now = new Date();
  await col.users().updateOne(
    { _id: full._id },
    { $set: { passwordHash: await hashPassword(next), passwordChangedAt: now, updatedAt: now } },
  );
  const revoked = await revokeUserSessions(full._id, { except: req.session?._id });
  res.json({ ok: true, revokedSessions: revoked });
}));

/** Appareils connectés : pour voir où l'on est connecté, et couper une session. */
router.get('/sessions', asyncRoute(async (req, res) => {
  const sessions = await col.sessions()
    .find({ userId: req.user._id }, { projection: { tokenHash: 0 } })
    .sort({ lastSeenAt: -1 })
    .limit(50)
    .toArray();
  res.json({
    data: sessions.map((s) => ({ ...s, current: String(s._id) === String(req.session?._id) })),
  });
}));

router.delete('/sessions/:id', asyncRoute(async (req, res) => {
  const ok = await revokeSession(oid(req.params.id, 'session'), req.user._id);
  if (!ok) throw new HttpError(404, 'Session introuvable');
  res.json({ revoked: true });
}));

export default router;
