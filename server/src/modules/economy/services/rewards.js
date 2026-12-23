import { dayOf, shiftDay } from '../domain/days.js';
import { current } from './publication.js';
import { isVip, runOperation, walletOf } from './wallet.js';

/**
 * Diamants de connexion : **une fois par jour civil**, pas à chaque connexion.
 * Sinon se déconnecter et revenir en boucle en fabriquerait à volonté.
 * Les jours de suite avancent dans le cycle réglé ; un jour manqué le reprend.
 */

/** Ce que rapporte la connexion d'aujourd'hui à ce portefeuille, faite ou à faire. */
export function dailyState(wallet, now = new Date()) {
  const rewards = current()?.rewards;
  if (!rewards?.enabled) return { enabled: false };
  const today = dayOf(now);
  const claimed = wallet.lastDailyDay === today;
  const following = wallet.lastDailyDay === shiftDay(today, -1);
  let streak = 1;
  if (claimed) streak = wallet.streak;
  else if (following) streak = wallet.streak + 1;
  const position = (streak - 1) % rewards.days.length;
  const multiplier = isVip(wallet, now) ? rewards.vipMultiplier : 1;
  const days = rewards.days.map((n) => n * multiplier);
  // Devenu VIP après coup, ou cycle modifié : ce qui a été reçu aujourd'hui ne change pas.
  if (claimed && Number.isInteger(wallet.lastDailyAmount)) days[position] = wallet.lastDailyAmount;
  return { enabled: true, today, claimed, streak, position, amount: days[position], days };
}

export async function claimDaily(userId) {
  const wallet = await walletOf(userId);
  const daily = dailyState(wallet);
  if (!daily.enabled || daily.claimed) return { granted: 0, daily };
  const { op, replayed } = await runOperation({
    userId,
    opId: `quotidien:${daily.today}`,
    type: 'daily',
    key: `daily:${daily.today}`,
    label: `Connexion du jour ${daily.streak}`,
    effect: {
      diamonds: daily.amount,
      daily: { day: daily.today, previousDay: wallet.lastDailyDay ?? null, streak: daily.streak },
    },
  });
  return { granted: replayed ? 0 : op.effect.diamonds, daily: { ...daily, claimed: true } };
}

/** Cadeau d'inscription : à la création du compte seulement, jamais aux comptes d'avant. */
export async function giveWelcome(userId) {
  const welcome = current()?.accounts.welcome;
  if (!welcome || !(welcome.diamonds || welcome.vipDays || welcome.scans)) return;
  await runOperation({
    userId, opId: 'bienvenue', type: 'welcome', key: 'welcome', label: 'Cadeau d\'inscription', effect: { ...welcome },
  });
}
