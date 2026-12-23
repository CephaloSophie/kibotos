import { HttpError } from '../../../core/http/HttpError.js';

/** Lit le JSON d'une série : fichier envoyé, texte collé ou corps JSON. */
export function readSeriesPayload(req) {
  const jsonFile = req.files?.json?.[0];
  if (jsonFile) {
    try {
      return JSON.parse(jsonFile.buffer.toString('utf8'));
    } catch (err) {
      throw new HttpError(400, `Fichier JSON illisible : ${err.message}`);
    }
  }
  if (typeof req.body?.json === 'string' && req.body.json.trim()) {
    try {
      return JSON.parse(req.body.json);
    } catch (err) {
      throw new HttpError(400, `JSON illisible : ${err.message}`);
    }
  }
  if (req.body && (req.body.series || req.body.cards)) return req.body;
  throw new HttpError(400, 'Aucun JSON fourni');
}
