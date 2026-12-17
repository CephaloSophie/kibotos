import path from 'node:path';
import express from 'express';
import { STORAGE_DIR } from '../images.js';
import { HttpError } from '../lib.js';

const router = express.Router();

/**
 * Visuels des séries privées : `/media/<collectionneur>/<série>/<fichier>`.
 *
 * Ils vivent hors du dossier public et ne sont servis qu'à leur propriétaire
 * (cookie de session ou jeton Bearer). Un autre compte reçoit 404.
 */
router.get('/:ownerId/:seriesId/:file', (req, res, next) => {
  const { ownerId, seriesId, file } = req.params;
  if (!req.user || String(req.user._id) !== ownerId) return next(new HttpError(404, 'Visuel introuvable'));
  if (!/^[a-f\d]{24}$/i.test(ownerId) || !/^[a-f\d]{24}$/i.test(seriesId) || !/^[A-Za-z0-9._-]{1,120}$/.test(file)) {
    return next(new HttpError(404, 'Visuel introuvable'));
  }
  const abs = path.join(STORAGE_DIR, ownerId, seriesId, file);
  res.setHeader('Cache-Control', 'private, max-age=86400');
  return res.sendFile(abs, { dotfiles: 'deny' }, (err) => {
    if (err && !res.headersSent) next(new HttpError(404, 'Visuel introuvable'));
  });
});

export default router;
