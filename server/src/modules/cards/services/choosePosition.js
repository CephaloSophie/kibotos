import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';

/** La place d'une nouvelle carte : celle qu'on demande si elle est libre, sinon la suite de la série. */
export async function choosePosition(seriesId, wanted) {
  const asked = Number.parseInt(wanted, 10);
  if (!Number.isInteger(asked) || asked <= 0) {
    const last = await col.cards().find({ seriesId }).project({ index: 1 }).sort({ index: -1 }).limit(1).next();
    return (last?.index ?? 0) + 1;
  }
  const taken = await col.cards().findOne({ seriesId, index: asked }, { projection: { _id: 1 } });
  if (taken) throw new HttpError(409, `La carte n° ${asked} existe déjà dans cette série`);
  return asked;
}
