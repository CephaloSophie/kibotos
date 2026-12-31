import { config } from '../../../core/config/config.js';

/** Lit un cookie sans dépendance : `a=1; b=2`. */
export function readCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === name) {
      try { return decodeURIComponent(part.slice(eq + 1).trim()); } catch { return null; }
    }
  }
  return null;
}

export function sessionCookie(token, { maxAgeSeconds } = {}) {
  const parts = [
    `${config.cookieName()}=${token ? encodeURIComponent(token) : ''}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${token ? maxAgeSeconds ?? config.sessionDays() * 86_400 : 0}`,
  ];
  if (config.cookieSecure()) parts.push('Secure');
  return parts.join('; ');
}
