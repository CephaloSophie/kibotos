import { stateOf } from './economyState.js';

export async function getEconomy({ user }) {
  return await stateOf(user);
}
