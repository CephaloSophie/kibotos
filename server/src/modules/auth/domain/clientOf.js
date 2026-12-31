export const clientIp = (req) => req.ip ?? req.socket?.remoteAddress ?? 'inconnue';

/**
 * L'appareil qui se connecte. Le client mobile reçoit son jeton dans la
 * réponse ; le navigateur, un cookie httpOnly.
 */
export const clientOf = (req) => ({
  kind: req.body?.client === 'mobile' || req.headers['x-kibotos-client'] === 'mobile' ? 'mobile' : 'web',
  userAgent: req.headers['user-agent'],
  ip: clientIp(req),
});
