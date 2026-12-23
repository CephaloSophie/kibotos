import { HttpError } from '../../../../core/http/HttpError.js';
import { normalize } from '../../../../core/text.js';
import { marketPrice } from '../../../cards/domain/pricing.js';
import { parsePrice } from './readPrice.js';

const text = (value, max) => String(value ?? '').trim().slice(0, max);

function readName(value) {
  const name = text(value, 160);
  if (!name) throw new HttpError(400, 'Le nom ne peut pas être vide');
  return { name, searchName: normalize(name) };
}

function readIndex(value) {
  const index = Number.parseInt(value, 10);
  if (!Number.isInteger(index) || index <= 0) throw new HttpError(400, 'Position invalide');
  return { index };
}

/** Le prix saisi est le prix source : la valeur retenue en découle. */
function readBasePrice(value) {
  const basePriceEur = parsePrice(value);
  return { basePriceEur, priceEur: marketPrice(basePriceEur) };
}

const READERS = {
  name: readName,
  number: (value, card) => ({ number: text(value, 40) || card.number }),
  index: readIndex,
  rarity: (value) => ({ rarity: text(value, 60) || null }),
  illustrator: (value) => ({ illustrator: text(value, 80) || null }),
  versions: (value) => ({ versions: Array.isArray(value) ? value.map(String).slice(0, 20) : [] }),
  basePriceEur: readBasePrice,
};

/** Ce qu'une correction change dans une carte du catalogue : seuls les champs envoyés. */
export function readCardChanges(body, card) {
  const changes = {};
  for (const [field, read] of Object.entries(READERS)) {
    if (body[field] !== undefined) Object.assign(changes, read(body[field], card));
  }
  return changes;
}
