import { col } from '../../../../core/database/collections.js';
import { HttpError } from '../../../../core/http/HttpError.js';
import { publicUser } from '../../../users/domain/publicUser.js';
import { normalizeUsername } from '../../../users/domain/username.js';

/** Un compte par son identifiant exact : pour donner à un membre de l'équipe le même `_id`. */
export async function findPlayerByUsername({ params }) {
  const user = await col.users().findOne({ username: normalizeUsername(params.username) }, { projection: { passwordHash: 0 } });
  if (!user) throw new HttpError(404, 'Compte introuvable');
  return publicUser(user);
}
