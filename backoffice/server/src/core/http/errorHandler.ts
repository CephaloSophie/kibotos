import type { ErrorRequestHandler } from 'express';
import { AppError } from '../errors/AppError.js';

const isDuplicate = (err: unknown): boolean => (err as { code?: unknown } | null)?.code === 11000;

/** Toute erreur sort en JSON, en français ; le détail technique reste au journal du serveur. */
// Express reconnaît un gestionnaire d'erreurs à ses quatre paramètres.
export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  if (res.headersSent) { res.end(); return; }
  if (err instanceof AppError) {
    res.status(err.status).json({
      error: err.message,
      ...(err.code ? { code: err.code } : {}),
      ...(err.details.length ? { details: err.details } : {}),
    });
    return;
  }
  if (isDuplicate(err)) { res.status(409).json({ error: 'Cet élément existe déjà' }); return; }
  const type = (err as { type?: string } | null)?.type;
  if (type === 'entity.parse.failed') { res.status(400).json({ error: 'JSON illisible' }); return; }
  if (type === 'entity.too.large') { res.status(413).json({ error: 'Contenu trop volumineux' }); return; }
  console.error('[erreur]', err);
  res.status(500).json({ error: 'Erreur interne' });
};
