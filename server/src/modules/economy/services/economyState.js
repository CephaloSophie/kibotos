import { binderLimits } from '../../binders/services/binderQuota.js';
import { current } from './publication.js';
import { dailyState } from './rewards.js';
import { scanState } from './scans.js';
import { convertibleBinders, visibleOffers } from './shop.js';
import { isVip, walletOf } from './wallet.js';

/** Annonces : jamais aux joueurs VIP quand le réglage le dit. */
function adsFor(vip) {
  const ads = current()?.ads;
  if (!ads?.enabled || (vip && ads.hiddenForVip)) return { enabled: false };
  return ads;
}

export async function stateOf(user) {
  const enabled = current() !== null;
  const wallet = await walletOf(user._id);
  const [scans, binders] = await Promise.all([scanState(user._id, wallet), binderLimits(user)]);
  const vip = isVip(wallet);
  return {
    enabled,
    diamonds: wallet.diamonds,
    vip: { active: vip, until: vip ? wallet.vipUntil : null },
    daily: dailyState(wallet),
    scans,
    binders,
    convertible: convertibleBinders(),
    offers: visibleOffers(wallet),
    ads: adsFor(vip),
  };
}
