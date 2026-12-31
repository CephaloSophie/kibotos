import { HttpError } from '../../../../core/http/HttpError.js';
import { Reply } from '../../../../core/http/Reply.js';
import { actorOf, audit } from '../../../audit/services/audit.js';
import { current } from '../../../economy/services/publication.js';
import { effectOf } from '../../../economy/services/shop.js';
import { parseOpId, runOperation } from '../../../economy/services/wallet.js';
import { loadPlayer } from './loadPlayer.js';

const wholeNumber = (raw, min, max, label) => {
  const n = raw === undefined || raw === null || raw === '' ? 0 : Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(400, `${label} : un entier de ${min} à ${max}`);
  return n;
};

/**
 * Don de l'équipe : diamants (négatifs pour une correction), jours VIP, scans,
 * un classeur. Même chemin et même `opId` que les achats : un nouvel essai du
 * back-office après une coupure ne donne pas deux fois.
 */
export async function grantToPlayer({ user: requestUser, params, body }) {
  const user = await loadPlayer(params.id);
  const b = body ?? {};
  const reason = String(b.reason ?? '').trim().slice(0, 200);
  if (!reason) throw new HttpError(400, 'Dites pourquoi : le motif reste au journal');

  const diamonds = wholeNumber(b.diamonds, -100_000, 100_000, 'Diamants');
  const vipDays = wholeNumber(b.vipDays, 0, 3650, 'Jours VIP');
  const scans = wholeNumber(b.scans, 0, 100_000, 'Scans');
  let binders = [];
  if (b.modelId) {
    const models = current()?.binderModels ?? [];
    if (!models.some((m) => m.id === String(b.modelId))) throw new HttpError(400, 'Modèle de classeur inconnu : publiez d\'abord les réglages');
    binders = effectOf([{ kind: 'BINDER', modelId: String(b.modelId), quantity: 1 }], models, 'don').binders;
  }
  if (!diamonds && !vipDays && !scans && !binders.length) throw new HttpError(400, 'Rien à donner');

  const { replayed } = await runOperation({
    userId: user._id,
    opId: parseOpId(b.opId),
    type: 'grant',
    key: `grant:${diamonds}:${vipDays}:${scans}:${b.modelId ?? ''}:${reason}`,
    label: reason,
    effect: { diamonds, vipDays, scans, binders },
    actor: actorOf(requestUser),
  });
  if (!replayed) {
    await audit(requestUser, 'player.grant', { type: 'user', id: user._id, label: user.username }, {
      comment: reason, meta: { diamonds, vipDays, scans, binder: binders[0]?.name ?? null },
    });
  }
  return Reply.operation({ ok: true, replayed }, { replayed });
}
