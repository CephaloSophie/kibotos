import { ObjectId } from 'mongodb';
import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { boosterLoad, boosterOf } from '../../series/domain/booster.js';

/**
 * Chaque série du lot reste dans son booster (boosterOf).
 * `before` : le lot avant une correction. Un lot validé avant qu'on abaisse le
 * booster reste corrigeable : on ne refuse que ce qui l'alourdit encore.
 */
export async function checkBoosters(planned, before = null) {
  const group = (list) => {
    const bySeries = new Map();
    for (const p of list) {
      const key = String(p.card.seriesId);
      if (!bySeries.has(key)) bySeries.set(key, []);
      bySeries.get(key).push({ cardId: p.card._id, quantity: p.quantity });
    }
    return bySeries;
  };
  const bySeries = group(planned);
  const previous = before ? group(before) : new Map();
  const series = await col.series()
    .find({ _id: { $in: [...bySeries.keys()].map((id) => new ObjectId(id)) } }, { projection: { name: 1, booster: 1 } })
    .toArray();
  for (const s of series) {
    const { size, countRepeats } = boosterOf(s);
    const load = boosterLoad(bySeries.get(String(s._id)), countRepeats);
    const was = boosterLoad(previous.get(String(s._id)) ?? [], countRepeats);
    if (load > size && load > was) {
      throw new HttpError(400, `« ${s.name} » : ${size} ${countRepeats ? 'exemplaires' : 'cartes différentes'} au plus par lot, ${load} reçus`);
    }
  }
}
