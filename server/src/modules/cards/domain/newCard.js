import { normalize } from '../../../core/text.js';
import { marketPrice } from './pricing.js';

const text = (value, max) => String(value ?? '').trim().slice(0, max);

/** Le numéro imprimé, à défaut d'un numéro donné : « 007/103 ». */
const printedNumber = (index, setNumber) => `${String(index).padStart(3, '0')}/${setNumber}`;

/** Une carte saisie à la main, telle qu'elle entre au catalogue ou dans une série privée. */
export function newCard(series, body, { index, basePriceEur, image, signature, now }) {
  const name = text(body.name, 160);
  return {
    seriesId: series._id,
    categoryId: series.categoryId,
    ownerId: series.ownerId ?? null,
    published: series.status === 'published',
    setNumber: series.setNumber,
    seriesCode: series.code,
    seriesName: series.name,
    language: series.language,
    index,
    number: text(body.number, 40) || printedNumber(index, series.setNumber),
    name,
    searchName: normalize(name),
    rarity: text(body.rarity, 60) || null,
    illustrator: text(body.illustrator, 80) || null,
    basePriceEur,
    priceEur: marketPrice(basePriceEur),
    currency: 'EUR',
    versions: Array.isArray(body.versions) ? body.versions.map(String).slice(0, 20) : [],
    image,
    remoteImage: null,
    sourceUrl: null,
    sourceId: null,
    extra: null,
    createdAt: now,
    updatedAt: now,
    createdBy: signature,
    updatedBy: signature,
  };
}
