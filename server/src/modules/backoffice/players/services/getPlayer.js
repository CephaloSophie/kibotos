import { binderLimits } from '../../../binders/services/binderQuota.js';
import { scanState } from '../../../economy/services/scans.js';
import { isVip, walletOf } from '../../../economy/services/wallet.js';
import { publicUser } from '../../../users/domain/publicUser.js';
import { loadPlayer, sizesOf } from './loadPlayer.js';

export async function getPlayer({ params }) {
  const user = await loadPlayer(params.id);
  const wallet = await walletOf(user._id);
  const [sizes, binders, scans] = await Promise.all([
    sizesOf([user._id]), binderLimits(user), scanState(user._id, wallet),
  ]);
  const size = sizes.get(String(user._id));
  return {
    ...publicUser(user),
    cards: size?.cards ?? 0,
    copies: size?.copies ?? 0,
    binders,
    scans,
    wallet: {
      diamonds: wallet.diamonds,
      vipUntil: isVip(wallet) ? wallet.vipUntil : null,
      scanCredits: wallet.scanCredits,
      streak: wallet.streak,
      lastDailyDay: wallet.lastDailyDay,
      binders: wallet.binders,
    },
  };
}
