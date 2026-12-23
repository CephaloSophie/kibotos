import { cached, userKey } from '../../../core/cache/statsCache.js';
import { buildBoard } from './buildBoard.js';

export async function getBoard(request) {
  const { userId, categoryId } = request.scope;
  const { seriesId, favorite, tag } = request.query;
  return cached(userKey(userId, 'board', seriesId, favorite, tag, categoryId), () => buildBoard(request));
}
