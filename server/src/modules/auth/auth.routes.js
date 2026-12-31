import express from 'express';
import { respond } from '../../core/http/respond.js';
import { clientOf } from './domain/clientOf.js';
import { loginLimiter, passwordLimiter, signupLimiter } from './middlewares/loginLimiters.js';
import { requireAuth } from './middlewares/requireAuth.js';
import { changePassword } from './services/changePassword.js';
import { closeSession } from './services/closeSession.js';
import { deleteMe } from './services/deleteMe.js';
import { getAuthConfig } from './services/getAuthConfig.js';
import { getMe } from './services/getMe.js';
import { listSessions } from './services/listSessions.js';
import { login } from './services/login.js';
import { logout } from './services/logout.js';
import { register } from './services/register.js';
import { updateMe } from './services/updateMe.js';

export const authRoutes = express.Router();

authRoutes.get('/config', respond(getAuthConfig));
authRoutes.post('/login', loginLimiter, (req, res, next) => respond(async (context) => {
  const reply = await login({ ...context, client: clientOf(req) });
  loginLimiter.reset(req);
  return reply;
})(req, res, next));
authRoutes.post('/register', signupLimiter, (req, res, next) => respond((context) => register({ ...context, client: clientOf(req) }), 201)(req, res, next));
authRoutes.post('/logout', respond(logout));

// Au-delà, il faut une session.
authRoutes.use(requireAuth);
authRoutes.get('/me', respond(getMe));
authRoutes.patch('/me', respond(updateMe));
authRoutes.delete('/me', passwordLimiter, respond(deleteMe));
authRoutes.post('/password', passwordLimiter, respond(changePassword));
authRoutes.get('/sessions', respond(listSessions));
authRoutes.delete('/sessions/:id', respond(closeSession));
