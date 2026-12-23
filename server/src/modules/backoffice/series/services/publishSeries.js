import { publishDirectly } from '../../../review/services/publishDirectly.js';

export async function publishSeries({ user, params }) {
  await publishDirectly(user, 'series', params.id);
  return { ok: true };
}
