import { binderLimits } from './binderQuota.js';

/** Classeurs occupés dans « Mes séries » et limite du compte (binderQuota.js). */
export async function getBinderLimits({ user }) {
  return await binderLimits(user);
}
