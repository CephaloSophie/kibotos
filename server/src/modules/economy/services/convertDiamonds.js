import { Reply } from '../../../core/http/Reply.js';
import { stateOf } from './economyState.js';
import { convertToBinder } from './shop.js';

/** Des diamants contre un classeur. */
export async function convertDiamonds({ user, body }) {
  const operation = await convertToBinder(user._id, body);
  return Reply.operation(await stateOf(user), operation);
}
