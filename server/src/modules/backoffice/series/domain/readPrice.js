import { HttpError } from '../../../../core/http/HttpError.js';

export function parsePrice(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  const p = Number(String(raw).replace(',', '.'));
  if (!Number.isFinite(p) || p < 0 || p > 1_000_000) throw new HttpError(400, 'Prix invalide');
  return Math.round(p * 100) / 100;
}
