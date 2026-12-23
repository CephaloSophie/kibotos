import { recordScan } from './scans.js';

/** Une carte vient d'être confirmée dans le viseur. */
export async function addScan({ user, body }) {
  return await recordScan(user._id, body?.scanId);
}
