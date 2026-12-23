import { cached, userKey } from '../../../core/cache/statsCache.js';
import { findIssues } from '../domain/issues.js';
import { loadInventoryState } from './loadInventoryState.js';

/** Les soucis détectés automatiquement dans la collection. */
export const inventoryIssues = ({ user }) => cached(
  userKey(user._id, 'inventory', 'issues'),
  async () => findIssues(await loadInventoryState(user)),
);
