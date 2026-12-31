import { HttpError } from '../../../../core/http/HttpError.js';
import { can } from '../../../auth/domain/roles.js';
import { receivePublication } from '../../../economy/services/publication.js';

export async function applyPublication({ user, body }) {
  if (!can(user, 'economy.publish')) throw new HttpError(403, 'Droits insuffisants pour publier les réglages');
  return await receivePublication(body);
}
