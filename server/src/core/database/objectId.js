import { ObjectId } from 'mongodb';
import { HttpError } from '../http/HttpError.js';

export function oid(value, label = 'identifiant') {
  if (value instanceof ObjectId) return value;
  if (typeof value === 'string' && /^[a-f\d]{24}$/i.test(value)) return new ObjectId(value);
  throw new HttpError(400, `${label} invalide`);
}
