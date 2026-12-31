import { col } from '../../../../core/database/collections.js';
import { pageMeta, pagination } from '../../../../core/http/pagination.js';
import { escapeRegex, normalize } from '../../../../core/text.js';
import { bindersUsedBy } from '../../../binders/services/binderQuota.js';
import { isVip } from '../../../economy/services/wallet.js';
import { publicUser } from '../../../users/domain/publicUser.js';
import { COUNT_MAX } from '../domain/limits.js';
import { sizesOf } from './loadPlayer.js';

export async function listPlayers({ query }) {
  const page = pagination(query, { defaultLimit: 25, maxLimit: 100 });
  const filter = {};
  const q = String(query.q ?? '').trim();
  if (q) {
    // Début de nom, d'identifiant ou d'adresse : trois index, jamais tous les comptes.
    const start = (value) => new RegExp(`^${escapeRegex(value)}`);
    filter.$or = [
      { username: start(q.toLowerCase()) }, { email: start(q.toLowerCase()) }, { searchName: start(normalize(q)) },
    ];
  }
  if (['active', 'disabled'].includes(query.status)) filter.status = query.status;

  const [users, total] = await Promise.all([
    col.users().find(filter, { projection: { passwordHash: 0 } })
      .sort({ createdAt: -1, _id: -1 }).skip(page.skip).limit(page.limit).toArray(),
    col.users().countDocuments(filter, { limit: COUNT_MAX }),
  ]);
  const ids = users.map((u) => u._id);
  const [sizes, usedBy, wallets] = await Promise.all([
    sizesOf(ids),
    bindersUsedBy(ids),
    col.wallets().find({ userId: { $in: ids } }, { projection: { userId: 1, diamonds: 1, vipUntil: 1 } }).toArray(),
  ]);
  const walletBy = new Map(wallets.map((w) => [String(w.userId), w]));

  return {
    data: users.map((u) => {
      const key = String(u._id);
      const wallet = walletBy.get(key);
      return {
        ...publicUser(u),
        cards: sizes.get(key)?.cards ?? 0,
        copies: sizes.get(key)?.copies ?? 0,
        bindersUsed: usedBy.get(key) ?? 0,
        diamonds: wallet?.diamonds ?? 0,
        vipUntil: isVip(wallet) ? wallet.vipUntil : null,
      };
    }),
    meta: { ...pageMeta(page, total), capped: total >= COUNT_MAX },
  };
}
