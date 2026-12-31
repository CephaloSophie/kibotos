import { normalize } from '../../../core/text.js';
import { marketPrice } from '../../cards/domain/pricing.js';
import { parseBooster } from './booster.js';

const dateOrNull = (raw) => (raw && !Number.isNaN(new Date(raw).getTime()) ? new Date(raw) : null);

/** Ce qu'un fichier d'import dit de la série, prêt à enregistrer. */
export function importedSeries(meta, { setNumber, cardCount, goals, logo, now, signature }) {
  return {
    code: String(meta.code ?? setNumber).toUpperCase().slice(0, 16),
    name: String(meta.name ?? meta.nom ?? `Série ${setNumber}`).trim().slice(0, 120),
    printedTotal: Number(meta.printedTotal ?? meta.total ?? setNumber) || cardCount,
    // Absent du fichier : le réglage déjà en place n'est pas écrasé.
    ...(meta.booster !== undefined ? { booster: parseBooster(meta.booster) } : {}),
    ...(goals ? { goals } : {}),
    releaseDate: dateOrNull(meta.releaseDate),
    ...(logo ? { logo } : {}),
    priceSource: meta.priceSource ?? null,
    pricesUpdatedAt: meta.pricesUpdatedAt ? new Date(meta.pricesUpdatedAt) : now,
    source: meta.source ?? null,
    updatedAt: now,
    updatedBy: signature,
  };
}

/**
 * Une carte importée. Elle porte la catégorie, le propriétaire et la visibilité
 * de sa série, pour être cherchée sans jointure.
 */
export function importedCard(card, { series, language, published, image, keepImage, now, signature }) {
  return {
    seriesId: series._id,
    categoryId: series.categoryId,
    ownerId: series.ownerId,
    published,
    setNumber: series.setNumber,
    seriesCode: series.code,
    seriesName: series.name,
    language,
    index: card.index,
    number: card.number,
    name: card.name,
    searchName: normalize(card.name),
    rarity: card.rarity,
    illustrator: card.illustrator,
    basePriceEur: Number.isFinite(card.priceEur) ? card.priceEur : null,
    priceEur: marketPrice(card.priceEur),
    currency: card.currency,
    versions: card.versions,
    // Une mise à jour sans visuel garde celui déjà en place.
    ...(image || !keepImage ? { image } : {}),
    remoteImage: card.remoteImage,
    sourceUrl: card.sourceUrl,
    sourceId: card.sourceId,
    extra: card.extra,
    updatedAt: now,
    updatedBy: signature,
  };
}
