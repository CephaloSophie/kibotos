import { normalize } from '../../../core/text.js';

/** Instantané dénormalisé de la carte, stocké dans chaque ligne de collection. */
export function cardSnapshot(card) {
  return {
    name: card.name,
    searchName: card.searchName ?? normalize(card.name),
    number: card.number,
    index: card.index,
    rarity: card.rarity ?? null,
    illustrator: card.illustrator ?? null,
    priceEur: card.priceEur ?? null,
    basePriceEur: card.basePriceEur ?? null,
    image: card.image ?? null,
    remoteImage: card.remoteImage ?? null,
    versions: card.versions ?? [],
    setNumber: card.setNumber,
    seriesCode: card.seriesCode ?? null,
    seriesName: card.seriesName ?? null,
    categoryId: card.categoryId ?? null,
    goals: card.goals ?? [],
  };
}
