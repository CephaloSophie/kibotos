import { scanState } from './scans.js';
import { walletOf } from './wallet.js';

export async function getScans({ user }) {
  return await scanState(user._id, await walletOf(user._id));
}
