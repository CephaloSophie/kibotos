import { stateOf } from './economyState.js';
import { claimDaily } from './rewards.js';

/** L'application s'ouvre : les diamants du jour, une fois par jour civil. */
export async function claimDailyDiamonds({ user }) {
  const { granted } = await claimDaily(user._id);
  return { granted, state: await stateOf(user) };
}
