import path from 'node:path';
import express from 'express';
import { HttpError } from '../../core/http/HttpError.js';
import { STORAGE_DIR } from './services/imageStorage.js';
import { checkMediaSignature } from './services/signedLinks.js';

export const mediaRoutes = express.Router();

/**
 * Visuels des séries privées : `/media/<collectionneur>/<série>/<fichier>`.
 *
 * Ils vivent hors du dossier public et ne sont servis qu'à leur propriétaire :
 * par sa session (cookie ou jeton), ou par une adresse signée que le serveur
 * lui a remise (`signedLinks.js`). Tout autre demandeur reçoit 404.
 */
mediaRoutes.get('/:ownerId/:seriesId/:file', (req, res, next) => {
  const { ownerId, seriesId, file } = req.params;
  const owner = req.user && String(req.user._id) === ownerId;
  const signed = !owner && checkMediaSignature(ownerId, seriesId, req.query.exp, req.query.sig);
  if (!owner && !signed) return next(new HttpError(404, 'Visuel introuvable'));
  if (!/^[a-f\d]{24}$/i.test(ownerId) || !/^[a-f\d]{24}$/i.test(seriesId) || !/^[A-Za-z0-9._-]{1,120}$/.test(file)) {
    return next(new HttpError(404, 'Visuel introuvable'));
  }
  const abs = path.join(STORAGE_DIR, ownerId, seriesId, file);
  res.setHeader('Cache-Control', 'private, max-age=86400');
  return res.sendFile(abs, { dotfiles: 'deny' }, (err) => {
    if (err && !res.headersSent) next(new HttpError(404, 'Visuel introuvable'));
  });
});
