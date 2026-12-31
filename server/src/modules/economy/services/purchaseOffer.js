import { Reply } from '../../../core/http/Reply.js';
import { stateOf } from './economyState.js';
import { buyOffer } from './shop.js';

/** Une offre de la boutique, payée en diamants. */
export async function purchaseOffer({ user, body }) {
  const operation = await buyOffer(user._id, body);
  return Reply.operation(await stateOf(user), operation);
}
