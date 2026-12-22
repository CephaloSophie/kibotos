import type { RequestHandler } from 'express';
import { asyncRoute } from '../../../core/http/asyncRoute.js';
import { StaffService } from '../../staff/services/StaffService.js';
import type { AuthService } from '../services/AuthService.js';
import type { SessionCookie } from '../services/SessionCookie.js';

/** Reconnaît la session, sans rien exiger. */
export const authenticate = (auth: AuthService, cookie: SessionCookie): RequestHandler => asyncRoute(async (req, _res, next) => {
  const token = cookie.read(req);
  const found = token ? await auth.resolve(token) : null;
  if (found) {
    req.staff = found.staff;
    req.actor = StaffService.actor(found.staff);
    req.sessionHash = found.hash;
  }
  next();
});
