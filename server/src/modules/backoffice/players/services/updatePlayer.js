import { col } from '../../../../core/database/collections.js';
import { HttpError } from '../../../../core/http/HttpError.js';
import { normalize } from '../../../../core/text.js';
import { audit, diff } from '../../../audit/services/audit.js';
import { forgetUser, revokeUserSessions } from '../../../auth/services/sessions.js';
import { parseBinderQuota } from '../../../binders/services/binderQuota.js';
import { publicUser } from '../../../users/domain/publicUser.js';
import { loadPlayer } from './loadPlayer.js';

export async function updatePlayer({ user: requestUser, params, body }) {
  const user = await loadPlayer(params.id);
  const next = {};
  if (body?.status !== undefined) {
    if (!['active', 'disabled'].includes(body.status)) throw new HttpError(400, 'Statut inconnu');
    next.status = body.status;
  }
  if (body?.displayName !== undefined) {
    next.displayName = String(body.displayName ?? '').trim().slice(0, 60) || user.username;
    next.searchName = normalize(next.displayName);
  }
  // Limite de classeurs du compte ; null le rend à la limite générale. Rien n'est retiré
  // à un compte qui la dépasse déjà : il ne peut simplement plus en ajouter.
  if (body?.maxBinders !== undefined) next.maxBinders = parseBinderQuota(body.maxBinders, { allowNull: true });

  const changes = diff(user, { ...user, ...next }, ['status', 'displayName', 'maxBinders']);
  if (!changes.length) return publicUser(user);

  await col.users().updateOne({ _id: user._id }, { $set: { ...next, updatedAt: new Date() } });
  // Un compte désactivé est déconnecté partout, tout de suite.
  if (next.status === 'disabled') await revokeUserSessions(user._id);
  forgetUser(user._id);
  await audit(requestUser, 'user.update', { type: 'user', id: user._id, label: user.username }, { changes });
  return publicUser(await loadPlayer(params.id));
}
